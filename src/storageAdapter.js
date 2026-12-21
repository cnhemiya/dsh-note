/**
 * 分段 2：storageAdapter（基础设施层；HLD 5.4；T-038 拆分）。
 * 浏览器本地存储适配器（默认 localStorage，全异步签名，便于替换 IndexedDB）。
 * v0.3.0（AC-06／C-17）：便签存于全局共享池（单键 NOTES_KEY），读写不再按会话分区；
 * readMeta 检得存量版本 <3 时把旧会话分区（dsh-note:s:*）迁移入全局池。
 */
import {
  META_KEY,
  NOTES_KEY,
  SESSION_KEY_PREFIX,
  SCHEMA_VERSION,
  PREFS_KEY,
} from './constants.js';

/**
 * 估算序列化值的 UTF-16 字节数（字符串长度×2）。
 * @param {unknown} value - 任意可 JSON 序列化值。
 * @returns {number} 估算字节数；不可序列化时返回 0。
 */
export function estimateBytes(value) {
  let json;
  try {
    json = JSON.stringify(value);
  } catch (_error) {
    return 0;
  }
  return typeof json === 'string' ? json.length * 2 : 0;
}

/**
 * 构造带原因码的错误（原因码供 UI 映射为本地化文案）。
 * @param {string} reason - 原因码：unavailable／read-failed／write-failed／corrupt。
 * @param {unknown} [cause] - 原始错误。
 * @returns {Error} 附 reason 字段的错误。
 */
export function makeStorageError(reason, cause) {
  const error = new Error(reason);
  error.reason = reason;
  if (cause !== undefined) error.cause = cause;
  return error;
}

/**
 * 提取错误原因码（store 与组件层提示映射共用；单一出处）。
 * @param {unknown} error - 任意错误。
 * @returns {string} 原因码；缺失时为 'unknown'。
 */
export function reasonOf(error) {
  return error && typeof error.reason === 'string' ? error.reason : 'unknown';
}

/**
 * 便签 id 生成：时间戳＋随机后缀，插件内唯一，不引外部依赖（HLD 5.4）。
 * @returns {string} 新 id。
 */
export function makeNoteId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

/**
 * 规范化便签实体（契约 C-10 字段集）；非法条目返回 null。
 * v0.1.3（AC-04／D-17）：实体不含 tags——旧存量数据与旧版导出文件中的 tags 字段在此静默丢弃。
 * v0.3.0（AC-06／D-30）：实体不含 sessionId——旧会话分区与旧版导出文件（含 sessionId）
 * 在此规范化时静默丢弃（全局化，C-17）。
 * @param {unknown} raw - 原始值。
 * @returns {object|null} {id, content, pinned, createdAt, updatedAt}。
 */
export function normalizeNote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : null;
  if (id === null) return null;
  const content = typeof raw.content === 'string' ? raw.content : '';
  const pinned = raw.pinned === true;
  const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now();
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt;
  return { id, content, pinned, createdAt, updatedAt };
}

/**
 * 创建浏览器本地存储适配器（默认 localStorage 实现，全异步签名，
 * 便于无缝替换 IndexedDB；HLD 5.4 签名级契约）。
 * v0.3.0（AC-06／C-17）：便签存于全局共享池（单键 NOTES_KEY），读写不再按会话分区；
 * readMeta 检得存量版本 <3 时把旧会话分区（dsh-note:s:*）迁移入全局池。
 * @param {object} [options] - {storage} 可注入存储对象（测试接缝）。
 * @returns {object} 适配器：readMeta／listNotes／writeNotes／putNote／deleteNote／
 *   replaceNotes／clearNotes／estimatePoolBytes／readPrefs／writePrefs。
 */
export function createStorageAdapter(options) {
  const storage = (options && options.storage) || (typeof globalThis !== 'undefined' ? globalThis.localStorage : undefined);

  function requireStorage() {
    if (!storage) throw makeStorageError('unavailable');
    return storage;
  }

  function readRaw(key) {
    try {
      return requireStorage().getItem(key);
    } catch (error) {
      // 存储层缺席（unavailable）保留原因，不折叠为 read-failed。
      if (error && error.reason === 'unavailable') throw error;
      throw makeStorageError('read-failed', error);
    }
  }

  function writeRaw(key, value) {
    try {
      requireStorage().setItem(key, value);
    } catch (error) {
      // 配额不足等写入失败：带原因抛出，由上层提示（NFR-005）。
      if (error && error.reason === 'unavailable') throw error;
      throw makeStorageError('write-failed', error);
    }
  }

  function removeRaw(key) {
    try {
      requireStorage().removeItem(key);
    } catch (error) {
      if (error && error.reason === 'unavailable') throw error;
      throw makeStorageError('write-failed', error);
    }
  }

  /**
   * 枚举全部存储键（兼容真实 localStorage 与注入的测试存储对象——
   * 不假设只有 localStorage，HLD 5.4）。优先标准 Storage API（length＋key(i)），
   * 次选 raw Map（测试内存存储）。
   * @returns {string[]} 键列表。
   */
  function enumerateKeys() {
    const store = storage;
    const keys = [];
    if (!store) return keys;
    if (typeof store.key === 'function' && typeof store.length === 'number') {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (typeof key === 'string') keys.push(key);
      }
      return keys;
    }
    if (store.raw && typeof store.raw.keys === 'function') {
      for (const key of store.raw.keys()) keys.push(key);
    }
    return keys;
  }

  /**
   * v0.3.0 迁移（AC-06／D-30）：旧会话分区（dsh-note:s:*）并入全局共享池。
   * 同 id 去重取 updatedAt 较新者（既有全局池内容亦并入）；合并后删除旧分区键；
   * 写回 NOTES_KEY。损坏分区跳过（不并笔记、仍删键）。同步实现
   * （readRaw／writeRaw／removeRaw 均为同步签名）。
   * @returns {void}
   */
  function migratePartitionsToGlobal() {
    const merged = new Map(); // id -> note（updatedAt 较新者胜）
    const addNotes = (items) => {
      if (!Array.isArray(items)) return;
      for (const item of items) {
        const normalized = normalizeNote(item);
        if (normalized === null) continue;
        const existing = merged.get(normalized.id);
        // 同 id 取 updatedAt 较新者（HLD 5.4）；并列（同值或同为 0）保留既有项——
        // 既有全局池先行、分区按枚举序并入，枚举顺序由存储实现决定（罕见场景，不设更强 tie-break）。
        if (existing === undefined || (normalized.updatedAt || 0) > (existing.updatedAt || 0)) {
          merged.set(normalized.id, normalized);
        }
      }
    };
    // 既有全局池内容（若有）先行并入。
    const globalRaw = readRaw(NOTES_KEY);
    if (globalRaw !== null && globalRaw !== undefined) {
      try {
        const parsedGlobal = JSON.parse(globalRaw);
        if (parsedGlobal && Array.isArray(parsedGlobal.notes)) addNotes(parsedGlobal.notes);
      } catch (_error) {
        // 全局池损坏：忽略既有内容，分区照常并入。
      }
    }
    // 枚举旧会话分区：并入笔记后删除旧键。
    const sessionKeys = enumerateKeys().filter((key) => key.indexOf(SESSION_KEY_PREFIX) === 0);
    for (const key of sessionKeys) {
      const raw = readRaw(key);
      if (raw !== null && raw !== undefined) {
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (_error) {
          parsed = null; // 损坏分区：跳过笔记，仍删键。
        }
        if (parsed && Array.isArray(parsed.notes)) addNotes(parsed.notes);
      }
      try {
        removeRaw(key);
      } catch (_error) {
        // 旧键删除失败不阻断迁移（下次读取重试）。
      }
    }
    // 写回全局池（仅有合并结果时；空池不建键，listNotes 对缺键返回空表）。
    if (merged.size > 0) {
      writeRaw(NOTES_KEY, JSON.stringify({ notes: Array.from(merged.values()) }));
    }
  }

  /**
   * 读取封套版本；无元数据时写入并返回默认（HLD 5.4）。
   * v0.3.0（AC-06／D-30）：存量版本 <3（或封套缺失而旧分区可能存在）时先把
   * 会话分区迁移入全局池，再写回封套。仅在版本缺失或变化时写回；写回失败
   * 静默降级，不阻断读取路径（避免配额耗尽时「可读却报错」）。
   * @returns {Promise<{schemaVersion: number, sourceVersion?: number}>} 封套。
   */
  async function readMeta() {
    const raw = readRaw(META_KEY);
    let storedVersion = null;
    if (raw !== null && raw !== undefined) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw makeStorageError('corrupt', error);
      }
      storedVersion = parsed && typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : null;
    }
    // v0.3.0 迁移：存量版本 <3（或封套缺失）→ 旧会话分区并入全局池。
    if (storedVersion === null || storedVersion < SCHEMA_VERSION) {
      migratePartitionsToGlobal();
    }
    // 封套：非当前版本保留 sourceVersion 来源记录；版本缺失或变化才写回，失败静默降级。
    const meta = storedVersion === SCHEMA_VERSION
      ? { schemaVersion: SCHEMA_VERSION }
      : { schemaVersion: SCHEMA_VERSION, sourceVersion: storedVersion === null ? undefined : storedVersion };
    if (storedVersion !== SCHEMA_VERSION) {
      try {
        writeRaw(META_KEY, JSON.stringify(meta));
      } catch (_error) {
        // 写回失败降级：读取结果照常返回，不阻断。
      }
    }
    return meta;
  }

  /**
   * 读取设置键（浏览器级全局单键；C-09 经 AC-05 扩展）。
   * 缺键返回 null；解析失败抛 corrupt——由 prefsStore 回落默认，不阻断面板（HLD 5.4）。
   * @returns {Promise<object|null>} 解析后的设置对象或 null。
   */
  async function readPrefs() {
    const raw = readRaw(PREFS_KEY);
    if (raw === null || raw === undefined) return null;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw makeStorageError('corrupt', error);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw makeStorageError('corrupt');
    }
    return parsed;
  }

  /**
   * 写入设置键（单键单 JSON；无版本封套——读时规范化容错，HLD 5.4）。
   * @param {object} prefs - 设置对象 {language, iconSize, panelWidth, panelHeight}。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function writePrefs(prefs) {
    writeRaw(PREFS_KEY, JSON.stringify(prefs));
  }

  /**
   * 读取全局共享池（v0.3.0，C-17：不再按会话分区）。
   * @returns {Promise<object[]>} 便签列表。
   */
  async function listNotes() {
    const raw = readRaw(NOTES_KEY);
    if (raw === null || raw === undefined) return [];
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw makeStorageError('corrupt', error);
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) {
      throw makeStorageError('corrupt');
    }
    const notes = [];
    for (const item of parsed.notes) {
      const normalized = normalizeNote(item);
      if (normalized) notes.push(normalized);
    }
    return notes;
  }

  /**
   * 写入全局共享池（内部一致性由本函数维护；v0.3.0，C-17）。
   * @param {object[]} notes - 便签列表。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function writeNotes(notes) {
    writeRaw(NOTES_KEY, JSON.stringify({ notes }));
  }

  /**
   * 写入或更新单条（全局池；内部维护一致性，HLD 5.4）。
   * @param {object} note - 便签实体。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function putNote(note) {
    const normalized = normalizeNote(note);
    if (normalized === null) throw makeStorageError('corrupt');
    const notes = await listNotes();
    const index = notes.findIndex((item) => item.id === normalized.id);
    if (index >= 0) notes[index] = normalized;
    else notes.push(normalized);
    await writeNotes(notes);
  }

  /**
   * 删除单条（全局池）。
   * @param {string} noteId - 便签 id。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function deleteNote(noteId) {
    const notes = (await listNotes()).filter((item) => item.id !== noteId);
    await writeNotes(notes);
  }

  /**
   * 整池替换（导入覆盖策略使用；HLD 4.3）。
   * @param {object[]} notes - 便签列表。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function replaceNotes(notes) {
    const normalized = [];
    for (const item of notes) {
      const entry = normalizeNote(item);
      if (entry) normalized.push(entry);
    }
    await writeNotes(normalized);
  }

  /**
   * 清空全局共享池（移除 NOTES_KEY）。
   * @returns {Promise<void>} 失败抛出带原因。
   */
  async function clearNotes() {
    removeRaw(NOTES_KEY);
  }

  /**
   * 估算一组便签的分区字节数（容量守卫用；HLD 5.4）。
   * @param {object[]} notes - 便签列表。
   * @returns {number} 估算字节数。
   */
  function estimatePoolBytes(notes) {
    return estimateBytes({ notes });
  }

  return {
    readMeta,
    listNotes,
    writeNotes,
    putNote,
    deleteNote,
    replaceNotes,
    clearNotes,
    estimatePoolBytes,
    readPrefs,
    writePrefs,
  };
}