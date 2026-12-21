/**
 * 分段 3：searchFilter、notesStore 与 prefsStore（领域模块层；HLD 4.3；T-038 拆分）。
 * filterSortNotes／pinnedNotesOf：纯过滤排序；createNotesStore：便签快照 store（写穿）；
 * normalizePrefs／createPrefsStore：设置规范化与快照 store。
 * v0.3.0（AC-06／C-17）：全局池——快照不含 sessionId，动作不携带会话参数。
 */
import {
  CAPACITY_LIMIT_BYTES,
  DEFAULT_PREFS,
  LANGUAGE_OPTIONS,
  ICON_SIZE_MIN,
  ICON_SIZE_MAX,
  PANEL_WIDTH_MIN,
  PANEL_WIDTH_MAX,
  PANEL_HEIGHT_MIN,
  PANEL_HEIGHT_MAX,
} from './constants.js';
import { reasonOf, makeNoteId, normalizeNote } from './storageAdapter.js';
import { applyImport } from './importExport.js';

/**
 * 纯函数：过滤＋排序（FR-006、FR-009、FR-010）。
 * 关键词大小写不敏感匹配 content；置顶筛选（标签筛选随 v0.1.3／AC-04 移除）；
 * 排序置顶恒顶、其次 updatedAt 倒序、再 createdAt 倒序兜底。
 * @param {object[]} notes - 便签列表。
 * @param {object} [filter] - {keyword, pinnedOnly}。
 * @returns {object[]} 过滤排序后的新列表；不落存储。
 */
export function filterSortNotes(notes, filter) {
  const source = Array.isArray(notes) ? notes : [];
  const spec = filter && typeof filter === 'object' ? filter : {};
  const keyword = typeof spec.keyword === 'string' ? spec.keyword.trim().toLowerCase() : '';
  const pinnedOnly = spec.pinnedOnly === true;
  const matched = source.filter((note) => {
    if (keyword && !String(note.content || '').toLowerCase().includes(keyword)) return false;
    if (pinnedOnly && note.pinned !== true) return false;
    return true;
  });
  matched.sort((a, b) => {
    const aPinned = a.pinned === true ? 1 : 0;
    const bPinned = b.pinned === true ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    const delta = (b.updatedAt || 0) - (a.updatedAt || 0);
    if (delta !== 0) return delta;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  return matched;
}

/**
 * 纯函数：置顶便签（按 updatedAt 倒序）。
 * @param {object[]} notes - 便签列表。
 * @returns {object[]} 置顶子集。
 */
export function pinnedNotesOf(notes) {
  const source = Array.isArray(notes) ? notes : [];
  return source
    .filter((note) => note.pinned === true)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

/**
 * 创建便签快照 store：快照＋订阅＋同引用发布（未变不通知；HLD 5.2 规则 1）。
 * 动作依次「变更内存快照 → 持久化 → 发布」；写穿语义，持久化失败时
 * 保留内存状态并标记脏数据（HLD 5.3）。
 * v0.3.0（AC-06／C-17）：全局池——快照不再含 sessionId，动作不再携带会话参数；
 * load 按 status 去重（ready／loading 时跳过，全局池共享不重复读取）。
 * @param {object} options - {adapter} 存储适配器。
 * @returns {object} store：getSnapshot／subscribe／load／createNote／
 *   updateNote／deleteNote／togglePin／importNotes。
 */
export function createNotesStore(options) {
  const adapter = options.adapter;
  const listeners = new Set();
  let snapshot = {
    notes: [],
    status: 'idle', // idle／loading／ready／error
    error: null,
    capacityWarning: false,
    dirty: false,
  };

  function getSnapshot() {
    return snapshot;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /** 同引用发布：关键字段均未变时不通知下游。 */
  function publish(next) {
    if (next === snapshot) return;
    const unchanged =
      next.status === snapshot.status &&
      next.notes === snapshot.notes &&
      next.error === snapshot.error &&
      next.capacityWarning === snapshot.capacityWarning &&
      next.dirty === snapshot.dirty;
    if (unchanged) return;
    snapshot = next;
    for (const listener of Array.from(listeners)) {
      try {
        listener(snapshot);
      } catch (error) {
        console.error('[dsh-note] store listener failed', error);
      }
    }
  }

  function capacityWarningFor(notes) {
    try {
      return adapter.estimatePoolBytes(notes) > CAPACITY_LIMIT_BYTES;
    } catch (_error) {
      return false;
    }
  }

  /**
   * 加载全局共享池（面板打开时；HLD 5.3）。
   * v0.3.0（AC-06／C-17）：无会话参数；按 status 去重——ready／loading 时跳过
   * （全局池共享，不重复读取）。readMeta 检得存量 <3 时触发会话分区迁移。
   * @returns {Promise<void>} 永 reject 语义：错误进入快照 error 字段。
   */
  async function load() {
    if (snapshot.status === 'ready' || snapshot.status === 'loading') return; // 已加载或加载中：不重复读取
    publish({
      notes: [],
      status: 'loading',
      error: null,
      capacityWarning: snapshot.capacityWarning,
      dirty: snapshot.dirty,
    });
    try {
      await adapter.readMeta(); // 版本比对与迁移入口（<3 触发会话分区迁移）
      const notes = await adapter.listNotes();
      publish({
        notes,
        status: 'ready',
        error: null,
        capacityWarning: capacityWarningFor(notes),
        dirty: false,
      });
    } catch (error) {
      publish({ notes: [], status: 'error', error: reasonOf(error), capacityWarning: false, dirty: false });
    }
  }

  /** 应用新便签集并发布（ready 态）。 */
  function applyNotes(notes) {
    publish({
      notes,
      status: 'ready',
      error: null,
      capacityWarning: capacityWarningFor(notes),
      dirty: false,
    });
  }

  /** 持久化失败：保留内存状态并标记脏数据（HLD 5.3）。 */
  function markPersistFailed(reason) {
    publish({ ...snapshot, dirty: true, error: reason });
  }

  /**
   * 新建便签（FR-003）：唯一 id、时间戳自动填充；默认不置顶。
   * v0.3.0（AC-06）：全局池——无所属会话。
   * @param {string} content - 纯文本内容。
   * @returns {Promise<{ok: boolean, note?: object, reason?: string}>} 结果。
   */
  async function createNote(content) {
    const now = Date.now();
    const note = {
      id: makeNoteId(),
      content: String(content == null ? '' : content),
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    applyNotes(snapshot.notes.concat([note]));
    try {
      await adapter.putNote(note);
      return { ok: true, note };
    } catch (error) {
      const reason = reasonOf(error);
      markPersistFailed(reason);
      return { ok: false, reason };
    }
  }

  /**
   * 更新便签内容与可选字段（FR-004、FR-007 的底层动作；FR-011 标签随 v0.1.3 移除）。
   * 内容未变时跳过 updatedAt 推进与列表重排（AC-02／D-09；UX-011 部分）。
   * v0.3.0（AC-06）：全局池——无会话参数。
   * @param {string} noteId - 便签 id。
   * @param {object} patch - {content?, pinned?}。
   * @returns {Promise<{ok: boolean, skipped?: boolean, reason?: string}>} 结果。
   */
  async function updateNote(noteId, patch) {
    const index = snapshot.notes.findIndex((item) => item.id === noteId);
    if (index < 0) return { ok: false, reason: 'not-found' };
    const current = snapshot.notes[index];
    const contentChanged =
      patch && typeof patch.content === 'string' && patch.content !== current.content;
    const pinnedChanged =
      patch && typeof patch.pinned === 'boolean' && patch.pinned !== current.pinned;
    if (!contentChanged && !pinnedChanged) {
      // 无实际变更：不推进 updatedAt、不发布、不持久化（避免列表无谓重排）。
      return { ok: true, skipped: true };
    }
    const next = { ...current };
    if (contentChanged) next.content = patch.content;
    if (pinnedChanged) next.pinned = patch.pinned;
    next.updatedAt = Date.now();
    const notes = snapshot.notes.slice();
    notes[index] = next;
    applyNotes(notes);
    try {
      await adapter.putNote(next);
      return { ok: true };
    } catch (error) {
      const reason = reasonOf(error);
      markPersistFailed(reason);
      return { ok: false, reason };
    }
  }

  /**
   * 删除便签（FR-005）：条目随操作一并移除。
   * @param {string} noteId - 便签 id。
   * @returns {Promise<{ok: boolean, reason?: string}>} 结果。
   */
  async function deleteNote(noteId) {
    const notes = snapshot.notes.filter((item) => item.id !== noteId);
    applyNotes(notes);
    try {
      await adapter.deleteNote(noteId);
      return { ok: true };
    } catch (error) {
      const reason = reasonOf(error);
      markPersistFailed(reason);
      return { ok: false, reason };
    }
  }

  /**
   * 切换置顶标记（FR-007）。
   * @param {string} noteId - 便签 id。
   * @returns {Promise<{ok: boolean, reason?: string}>} 结果。
   */
  async function togglePin(noteId) {
    const current = snapshot.notes.find((item) => item.id === noteId);
    if (!current) return { ok: false, reason: 'not-found' };
    return updateNote(noteId, { pinned: current.pinned !== true });
  }

  /**
   * 导入执行（FR-013）：按策略处理冲突。
   * v0.3.0（AC-06）：全局池——入站便签不再赋 sessionId（normalizeNote 已丢弃）。
   * @param {object[]} importedNotes - 导入的便签列表。
   * @param {'overwrite'|'skip'} strategy - 冲突策略。
   * @returns {Promise<{ok: boolean, applied?: number, skipped?: number, reason?: string}>} 结果。
   */
  async function importNotes(importedNotes, strategy) {
    const incoming = [];
    for (const item of Array.isArray(importedNotes) ? importedNotes : []) {
      const normalized = normalizeNote(item);
      if (normalized === null) continue;
      incoming.push(normalized); // 全局池：无会话归属（C-12 已废止，C-17）
    }
    const result = applyImport(snapshot.notes, incoming, strategy);
    applyNotes(result.notes);
    try {
      await adapter.replaceNotes(result.notes);
      return { ok: true, applied: result.appliedCount, skipped: result.skippedCount };
    } catch (error) {
      const reason = reasonOf(error);
      markPersistFailed(reason);
      return { ok: false, reason };
    }
  }

  return {
    getSnapshot,
    subscribe,
    load,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
    importNotes,
  };
}

/**
 * 规范化设置对象（读时容错；HLD 5.4）：language 非枚举回落 auto；
 * iconSize 非 [ICON_SIZE_MIN, ICON_SIZE_MAX] 内整数回落默认（Q-12／D-21）；
 * panelWidth／panelHeight 非 [PANEL_*_MIN, PANEL_*_MAX] 内整数回落默认（FR-020／D-30）。
 * @param {unknown} raw - 原始值（解析对象、存储缺席或 corrupt 回落时任意值）。
 * @returns {{language: string, iconSize: number, panelWidth: number, panelHeight: number}} 规范化设置。
 */
export function normalizePrefs(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const language = LANGUAGE_OPTIONS.indexOf(source.language) >= 0
    ? source.language
    : DEFAULT_PREFS.language;
  const iconSize = typeof source.iconSize === 'number'
    && Number.isInteger(source.iconSize)
    && source.iconSize >= ICON_SIZE_MIN
    && source.iconSize <= ICON_SIZE_MAX
    ? source.iconSize
    : DEFAULT_PREFS.iconSize;
  const panelWidth = typeof source.panelWidth === 'number'
    && Number.isInteger(source.panelWidth)
    && source.panelWidth >= PANEL_WIDTH_MIN
    && source.panelWidth <= PANEL_WIDTH_MAX
    ? source.panelWidth
    : DEFAULT_PREFS.panelWidth;
  const panelHeight = typeof source.panelHeight === 'number'
    && Number.isInteger(source.panelHeight)
    && source.panelHeight >= PANEL_HEIGHT_MIN
    && source.panelHeight <= PANEL_HEIGHT_MAX
    ? source.panelHeight
    : DEFAULT_PREFS.panelHeight;
  return { language, iconSize, panelWidth, panelHeight };
}

/**
 * 创建设置快照 store（浏览器级全局，跨会话；HLD 4.3）：快照＋订阅＋同引用发布
 * （与 notesStore 同构）。动作依次「变更内存快照 → 持久化 → 发布」；写穿语义——
 * 持久化失败返回 {ok:false, reason} 由组件层提示（同 notesStore 动作模式）。
 * 读取失败（unavailable／read-failed／corrupt）保留默认，不阻断面板（HLD 5.4）。
 * @param {object} options - {adapter} 存储适配器。
 * @returns {object} store：getSnapshot／subscribe／load／set／reset。
 */
export function createPrefsStore(options) {
  const adapter = options.adapter;
  const listeners = new Set();
  let snapshot = {
    language: DEFAULT_PREFS.language,
    iconSize: DEFAULT_PREFS.iconSize,
    panelWidth: DEFAULT_PREFS.panelWidth,
    panelHeight: DEFAULT_PREFS.panelHeight,
  };

  function getSnapshot() {
    return snapshot;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  /** 同引用发布：各字段均未变时不通知下游。 */
  function publish(next) {
    if (next === snapshot) return;
    const unchanged =
      next.language === snapshot.language &&
      next.iconSize === snapshot.iconSize &&
      next.panelWidth === snapshot.panelWidth &&
      next.panelHeight === snapshot.panelHeight;
    if (unchanged) return;
    snapshot = next;
    for (const listener of Array.from(listeners)) {
      try {
        listener(snapshot);
      } catch (error) {
        console.error('[dsh-note] prefs listener failed', error);
      }
    }
  }

  /**
   * 加载设置（插件装配时异步调用；加载期间用默认——设置为次级面，不阻断挂载）。
   * 读取失败保留默认，不抛（HLD 5.4：corrupt 不阻断面板）。
   * @returns {Promise<void>} 永 reject 语义。
   */
  async function load() {
    try {
      const stored = await adapter.readPrefs();
      publish(normalizePrefs(stored));
    } catch (_error) {
      // 保留默认：读取失败不阻断面板（与便签键 corrupt 兜底同语义）。
    }
  }

  /**
   * 写穿更新：先发布后持久化；失败返回原因由组件层提示。
   * @param {object} patch - {language?, iconSize?, panelWidth?, panelHeight?}。
   * @returns {Promise<{ok: boolean, reason?: string}>} 结果。
   */
  async function set(patch) {
    const next = normalizePrefs({
      ...snapshot,
      ...(patch && typeof patch === 'object' ? patch : {}),
    });
    publish(next);
    try {
      await adapter.writePrefs(next);
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: reasonOf(error) };
    }
  }

  /** 恢复默认（Q-12／D-21：恢复默认入口；写穿语义同 set；FR-020 面板大小一并重置）。 */
  async function reset() {
    return set({
      language: DEFAULT_PREFS.language,
      iconSize: DEFAULT_PREFS.iconSize,
      panelWidth: DEFAULT_PREFS.panelWidth,
      panelHeight: DEFAULT_PREFS.panelHeight,
    });
  }

  return { getSnapshot, subscribe, load, set, reset };
}
