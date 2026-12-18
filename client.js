// dsh-note 客户端半：注册层＋全部客户端代码。
// 无构建单文件、纯 JavaScript＋React.createElement（决策 D-03）。
// 内部分段按依赖顺序（HLD 4.1/4.3）：
//   1 常量与内联语言字典 → 2 storageAdapter → 3 notesStore、searchFilter 与 prefsStore
//   → 4 importExport → 5 sendBridge → 6 uiStore 与 toast → 7 公共组件
//   → 8 业务组件（NoteEntryButton、PinnedStrip、NotePanel 及其子件）→ 9 注册层。
// 红线：仅 require('react')（R-07）；颜色仅 --dsw-alias-* 令牌（R-08）；
// 组件外不写 DOM、不向宿主页面追加第二个应用（R-09）；不写会话事件（R-10）。
window.__ModuleLoader__.load({
  id: '@local/dsh-note',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /* ========================================================================
     * 分段 1：常量与内联语言字典
     * ==================================================================== */

    /** 元数据键：存 {schemaVersion} 封套（契约 C-09）。 */
    const META_KEY = 'dsh-note:meta';
    /** 会话分区键前缀：dsh-note:s:<sessionId>（契约 C-09）。 */
    const SESSION_KEY_PREFIX = 'dsh-note:s:';
    /** 当前数据版本（契约 C-10）；读取时比对并尽力而为迁移。v0.1.3：1→2（AC-04／D-17，标签移除）。 */
    const SCHEMA_VERSION = 2;
    /** 可导入的历史版本：v1（条目含 tags 字段，规范化时静默丢弃；Q-11 裁决）。 */
    const IMPORTABLE_LEGACY_VERSIONS = [1];
    /** 容量守卫阈值：分区估算字节（字符串长度×2 计 UTF-16 字节）。 */
    const CAPACITY_LIMIT_BYTES = 4 * 1024 * 1024;
    /** 搜索输入防抖毫秒数（FR-009）。 */
    const SEARCH_DEBOUNCE_MS = 300;
    /** 编辑自动保存防抖毫秒数（AC-02／D-09；选定值，报告说明）。 */
    const AUTO_SAVE_DEBOUNCE_MS = 500;
    /** 置顶快捷条展示上限（暂定值；SRS Q-07 未裁决）。 */
    const PINNED_STRIP_LIMIT = 6;
    /** 设置键：浏览器级全局单键（JSON {language, iconSize}）；非会话分区（C-09 经 AC-05 扩展）。 */
    const PREFS_KEY = 'dsh-note:prefs';
    /** 设置默认值：默认值单一出处（HLD 4.3 prefsStore；FR-016／FR-017 默认态）。 */
    const DEFAULT_PREFS = Object.freeze({ language: 'auto', iconSize: 20 });
    /** 图标大小合法范围（含端点；裁决 9b／FR-017；上限 28→256 经 D-24 修订；非法值回落默认，Q-12／D-21）。 */
    const ICON_SIZE_MIN = 12;
    const ICON_SIZE_MAX = 256;
    /** 语言设置枚举（裁决 3a：三态；auto＝跟随系统，裁决 2a）。 */
    const LANGUAGE_OPTIONS = Object.freeze(['auto', 'zh', 'en']);
    /** 提示条自动消失毫秒数。 */
    const TOAST_DISMISS_MS = 4000;
    /** locale 命名空间：内联字典经客户端 locale 服务注册。 */
    const LOCALE_NS = 'dshNote';
    /** 槽位键（契约 C-08；v0.1.3 修订：入口注册于 input.right，见 AC-03／D-17）。 */
    const SLOT_DOCK = 'conversation.composer.dock';
    const SLOT_INPUT_RIGHT = 'conversation.input.right';
    const SLOT_OVERLAY = 'shell.overlay';
    /** 自有槽位注册 id（契约 C-08）。 */
    const ID_ENTRY = 'note-entry';
    const ID_STRIP = 'note-pinned-strip';
    const ID_PANEL = 'note-panel';
    /** order 为暂定值（input.right 现无其他占用；旧 dock 占用 0、1、10）；安装后实机核验。 */
    const ORDER_ENTRY = 2;
    const ORDER_STRIP = 3;
    const ORDER_PANEL = 20;

    /**
     * 内联语言字典（en）：键集与 locale/en.json 的 UI 键一致。
     * 全部可见文本经此输出，无硬编码文案（契约 C-14）。
     */
    const DICT_EN = {
      'entry.label': 'Notes',
      'entry.tooltip': 'Open the notes panel',
      'strip.label': 'Pinned notes',
      'note.untitled': '(empty note)',
      'panel.title': 'Notes',
      'panel.close': 'Close',
      'panel.closeEditor': 'Close editor',
      'panel.new': 'New note',
      'panel.searchPlaceholder': 'Search note content',
      'panel.filterPinned': 'Pinned only',
      'panel.filterReset': 'Reset filters',
      'panel.loading': 'Loading…',
      'panel.errorTitle': 'Failed to load notes',
      'panel.retry': 'Retry',
      'panel.noSessionTitle': 'No session selected',
      'panel.noSessionBody': 'Open a session to use notes.',
      'panel.emptyTitle': 'No notes yet',
      'panel.emptyBody': 'Select New note to write your first note.',
      'panel.emptySearchTitle': 'No matching notes',
      'panel.emptySearchBody': 'Adjust the keyword or reset filters.',
      'panel.rowSelect': 'Select note',
      'panel.rowPin': 'Pin',
      'panel.rowUnpin': 'Unpin',
      'panel.rowDelete': 'Delete note',
      'panel.rowSend': 'Send to conversation',
      'panel.editorPlaceholder': 'Write a note…',
      'panel.editorLabel': 'Note content',
      'panel.save': 'Save',
      'panel.saved': 'Saved',
      'panel.saveUnsaved': 'Save (unsaved)',
      'panel.delete': 'Delete',
      'panel.deleted': 'Note deleted',
      'panel.confirmDeleteTitle': 'Delete note',
      'panel.confirmDeleteBody': 'This cannot be undone. Delete this note?',
      'panel.confirmDeleteConfirm': 'Delete',
      'panel.confirmDeleteCancel': 'Cancel',
      'panel.pin': 'Pinned',
      'panel.import': 'Import',
      'panel.export': 'Export',
      'panel.exportAll': 'Export all ({count})',
      'panel.exportSelected': 'Export selected ({count})',
      'panel.exportEmpty': 'There is nothing to export',
      'panel.exportOk': 'Exported {count} notes',
      'panel.exportFailed': 'Export failed',
      'panel.importPreview': 'Import preview: {count} notes, {conflicts} conflict with existing notes (same id, different version)',
      'panel.importConflictList': 'Conflicting notes',
      'panel.importOverwrite': 'Overwrite',
      'panel.importSkip': 'Skip conflicts',
      'panel.importCancel': 'Cancel',
      'panel.importOk': 'Import done: {applied} applied, {skipped} skipped',
      'panel.importBadJson': 'Import failed: the file is not valid JSON',
      'panel.importBadNotes': 'Import failed: the file has no notes array',
      'panel.importBadVersion': 'Import failed: unsupported data version',
      'panel.importEmptyFile': 'Import failed: the file contains no notes',
      'panel.importReadFailed': 'Import failed: the file could not be read',
      'panel.sendOk': 'Inserted into the conversation input',
      'panel.sendNoInput': 'The conversation input is unavailable',
      'panel.sendEmpty': 'The note is empty',
      'panel.sendRejected': 'The input area refused the insertion; please retry',
      'panel.storageReadFailed': 'Failed to read the stored notes',
      'panel.storageWriteFailed': 'Save failed: browser storage is unavailable or the quota is exceeded',
      'panel.storageCorrupt': 'The stored data is malformed',
      'panel.storageCapacity': 'Notes are nearing the storage limit; consider exporting a backup',
      'panel.toastDismiss': 'Dismiss',
      'options.settings': 'Options',
      'options.title': 'Options',
      'options.language': 'Language',
      'options.languageAuto': 'Follow system',
      'options.languageZh': '中文',
      'options.languageEn': 'English',
      'options.iconSize': 'Icon size',
      'options.iconSizeHint': '{min}–{max} px',
      'options.iconSizeInvalid': 'Invalid value; reverted to the default ({size})',
      'options.restoreDefaults': 'Restore defaults',
    };

    /**
     * 内联语言字典（zh）：键集与 locale/zh.json 的 UI 键一致。
     */
    const DICT_ZH = {
      'entry.label': '便签',
      'entry.tooltip': '打开便签管理面板',
      'strip.label': '置顶便签',
      'note.untitled': '（无内容）',
      'panel.title': '便签管理',
      'panel.close': '关闭',
      'panel.closeEditor': '收起编辑区',
      'panel.new': '新建便签',
      'panel.searchPlaceholder': '搜索便签内容',
      'panel.filterPinned': '仅看置顶',
      'panel.filterReset': '重置筛选',
      'panel.loading': '加载中…',
      'panel.errorTitle': '读取便签失败',
      'panel.retry': '重试',
      'panel.noSessionTitle': '当前没有选中的会话',
      'panel.noSessionBody': '打开一个会话后再使用便签。',
      'panel.emptyTitle': '还没有便签',
      'panel.emptyBody': '点击「新建便签」记录第一条想法。',
      'panel.emptySearchTitle': '没有匹配的便签',
      'panel.emptySearchBody': '调整关键词，或重置筛选。',
      'panel.rowSelect': '选择便签',
      'panel.rowPin': '置顶',
      'panel.rowUnpin': '取消置顶',
      'panel.rowDelete': '删除便签',
      'panel.rowSend': '发送到对话',
      'panel.editorPlaceholder': '记录想法…',
      'panel.editorLabel': '便签内容',
      'panel.save': '保存',
      'panel.saved': '已保存',
      'panel.saveUnsaved': '保存（未保存）',
      'panel.delete': '删除',
      'panel.deleted': '便签已删除',
      'panel.confirmDeleteTitle': '删除便签',
      'panel.confirmDeleteBody': '删除后不可恢复。确定删除这条便签吗？',
      'panel.confirmDeleteConfirm': '删除',
      'panel.confirmDeleteCancel': '取消',
      'panel.pin': '置顶',
      'panel.import': '导入',
      'panel.export': '导出',
      'panel.exportAll': '导出全部（{count} 条）',
      'panel.exportSelected': '导出所选（{count} 条）',
      'panel.exportEmpty': '没有可导出的便签',
      'panel.exportOk': '已导出 {count} 条便签',
      'panel.exportFailed': '导出失败',
      'panel.importPreview': '导入预览：共 {count} 条，其中 {conflicts} 条与现有便签冲突（同 id 且版本不同）',
      'panel.importConflictList': '冲突便签',
      'panel.importOverwrite': '覆盖导入',
      'panel.importSkip': '跳过冲突',
      'panel.importCancel': '取消',
      'panel.importOk': '导入完成：应用 {applied} 条，跳过 {skipped} 条',
      'panel.importBadJson': '导入失败：文件不是合法 JSON',
      'panel.importBadNotes': '导入失败：文件缺少 notes 数组',
      'panel.importBadVersion': '导入失败：数据版本不支持',
      'panel.importEmptyFile': '导入失败：文件中没有便签',
      'panel.importReadFailed': '导入失败：文件读取失败',
      'panel.sendOk': '已插入对话输入区',
      'panel.sendNoInput': '对话输入区暂不可用',
      'panel.sendEmpty': '便签内容为空',
      'panel.sendRejected': '输入区拒绝插入，请重试',
      'panel.storageReadFailed': '读取便签数据失败',
      'panel.storageWriteFailed': '保存失败：浏览器存储不可用或配额不足',
      'panel.storageCorrupt': '存储数据格式异常',
      'panel.storageCapacity': '便签数据已接近存储上限，建议导出备份',
      'panel.toastDismiss': '关闭提示',
      'options.settings': '选项',
      'options.title': '选项',
      'options.language': '语言',
      'options.languageAuto': '跟随系统',
      'options.languageZh': '中文',
      'options.languageEn': 'English',
      'options.iconSize': '图标大小',
      'options.iconSizeHint': '{min}–{max} 像素',
      'options.iconSizeInvalid': '数值无效，已恢复默认（{size}）',
      'options.restoreDefaults': '恢复默认',
    };

    /* ========================================================================
     * 分段 2：storageAdapter（基础设施层；HLD 5.4）
     * ==================================================================== */

    /**
     * 估算序列化值的 UTF-16 字节数（字符串长度×2）。
     * @param {unknown} value - 任意可 JSON 序列化值。
     * @returns {number} 估算字节数；不可序列化时返回 0。
     */
    function estimateBytes(value) {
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
    function makeStorageError(reason, cause) {
      const error = new Error(reason);
      error.reason = reason;
      if (cause !== undefined) error.cause = cause;
      return error;
    }

    /**
     * 提取错误原因码（store 与组件层提示映射共用；notesStore 原内部函数提升，
     * prefsStore 复用——单一出处）。
     * @param {unknown} error - 任意错误。
     * @returns {string} 原因码；缺失时为 'unknown'。
     */
    function reasonOf(error) {
      return error && typeof error.reason === 'string' ? error.reason : 'unknown';
    }

    /**
     * 便签 id 生成：时间戳＋随机后缀，插件内唯一，不引外部依赖（HLD 5.4）。
     * @returns {string} 新 id。
     */
    function makeNoteId() {
      return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    }

    /**
     * 规范化便签实体（契约 C-10 字段集）；非法条目返回 null。
     * v0.1.3（AC-04／D-17）：实体不含 tags——旧存量数据与旧版导出文件中的
     * tags 字段在此静默丢弃（Q-11 裁决：内容字段无损，下次保存即清除）。
     * @param {unknown} raw - 原始值。
     * @returns {object|null} {id, sessionId, content, pinned, createdAt, updatedAt}。
     */
    function normalizeNote(raw) {
      if (!raw || typeof raw !== 'object') return null;
      const id = typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : null;
      if (id === null) return null;
      const sessionId = typeof raw.sessionId === 'string' ? raw.sessionId : '';
      const content = typeof raw.content === 'string' ? raw.content : '';
      const pinned = raw.pinned === true;
      const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now();
      const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt;
      return { id, sessionId, content, pinned, createdAt, updatedAt };
    }

    /**
     * 创建浏览器本地存储适配器（默认 localStorage 实现，全异步签名，
     * 便于无缝替换 IndexedDB；HLD 5.4 签名级契约）。
     * @param {object} [options] - {storage} 可注入存储对象（测试接缝）。
     * @returns {object} 适配器：readMeta／listNotes／putNote／deleteNote／
     *   replaceNotes／clearSession／estimateSessionBytes／readPrefs／writePrefs。
     */
    function createStorageAdapter(options) {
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

      /** 会话分区键（C-09）。 */
      function sessionKey(sessionId) {
        return SESSION_KEY_PREFIX + sessionId;
      }

      /**
       * 版本比对与迁移入口（尽力而为，前向兼容；HLD 1.3 第 5 条）。
       * 当前版本为 1；缺失或非法版本回到默认封套；更高版本保留来源记录。
       * @param {unknown} meta - 读取到的封套。
       * @returns {{schemaVersion: number, sourceVersion?: number}} 迁移后封套。
       */
      function migrateMeta(meta) {
        if (!meta || typeof meta !== 'object' || typeof meta.schemaVersion !== 'number') {
          return { schemaVersion: SCHEMA_VERSION };
        }
        if (meta.schemaVersion === SCHEMA_VERSION) return { schemaVersion: SCHEMA_VERSION };
        return { schemaVersion: SCHEMA_VERSION, sourceVersion: meta.schemaVersion };
      }

      /**
       * 读取封套版本；无元数据时写入并返回默认（HLD 5.4）。
       * 仅在版本缺失或变化时写回；写回失败静默降级，不阻断读取路径
       * （避免配额耗尽时「可读却报错」）。
       * @returns {Promise<{schemaVersion: number}>} 封套。
       */
      async function readMeta() {
        const raw = readRaw(META_KEY);
        if (raw === null || raw === undefined) {
          const meta = { schemaVersion: SCHEMA_VERSION };
          try {
            writeRaw(META_KEY, JSON.stringify(meta));
          } catch (_error) {
            // 写回失败降级：仍返回默认封套，不阻断后续读取。
          }
          return meta;
        }
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (error) {
          throw makeStorageError('corrupt', error);
        }
        const meta = migrateMeta(parsed);
        const storedVersion = parsed && typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : null;
        if (storedVersion !== SCHEMA_VERSION) {
          // 版本缺失或变化才写回；失败静默降级，读取结果照常返回。
          try {
            writeRaw(META_KEY, JSON.stringify(meta));
          } catch (_error) {
            // 同上。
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
       * @param {object} prefs - 设置对象 {language, iconSize}。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function writePrefs(prefs) {
        writeRaw(PREFS_KEY, JSON.stringify(prefs));
      }

      /**
       * 读取会话分区（C-12：只访问指定会话键）。
       * @param {string} sessionId - 会话标识。
       * @returns {Promise<object[]>} 便签列表。
       */
      async function listNotes(sessionId) {
        const raw = readRaw(sessionKey(sessionId));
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
       * 写入整分区（内部一致性由本函数维护）。
       * @param {string} sessionId - 会话标识。
       * @param {object[]} notes - 便签列表。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function writeSession(sessionId, notes) {
        writeRaw(sessionKey(sessionId), JSON.stringify({ notes }));
      }

      /**
       * 写入或更新单条；内部维护分区一致性（HLD 5.4）。
       * @param {object} note - 便签实体。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function putNote(note) {
        const normalized = normalizeNote(note);
        if (normalized === null) throw makeStorageError('corrupt');
        const notes = await listNotes(normalized.sessionId);
        const index = notes.findIndex((item) => item.id === normalized.id);
        if (index >= 0) notes[index] = normalized;
        else notes.push(normalized);
        await writeSession(normalized.sessionId, notes);
      }

      /**
       * 删除单条。
       * @param {string} sessionId - 会话标识。
       * @param {string} noteId - 便签 id。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function deleteNote(sessionId, noteId) {
        const notes = (await listNotes(sessionId)).filter((item) => item.id !== noteId);
        await writeSession(sessionId, notes);
      }

      /**
       * 整分区替换（导入覆盖策略使用；HLD 4.3）。
       * @param {string} sessionId - 会话标识。
       * @param {object[]} notes - 便签列表。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function replaceNotes(sessionId, notes) {
        const normalized = [];
        for (const item of notes) {
          const entry = normalizeNote(item);
          if (entry) normalized.push(entry);
        }
        await writeSession(sessionId, normalized);
      }

      /**
       * 清空会话分区。
       * @param {string} sessionId - 会话标识。
       * @returns {Promise<void>} 失败抛出带原因。
       */
      async function clearSession(sessionId) {
        removeRaw(sessionKey(sessionId));
      }

      /**
       * 估算一组便签的分区字节数（容量守卫用；HLD 5.4）。
       * @param {object[]} notes - 便签列表。
       * @returns {number} 估算字节数。
       */
      function estimateSessionBytes(notes) {
        return estimateBytes({ notes });
      }

      return {
        readMeta,
        listNotes,
        putNote,
        deleteNote,
        replaceNotes,
        clearSession,
        estimateSessionBytes,
        readPrefs,
        writePrefs,
      };
    }

    /* ========================================================================
     * 分段 3：searchFilter、notesStore 与 prefsStore（领域模块层；HLD 4.3）
     * ==================================================================== */

    /**
     * 纯函数：过滤＋排序（FR-006、FR-009、FR-010）。
     * 关键词大小写不敏感匹配 content；置顶筛选（标签筛选随 v0.1.3／AC-04 移除）；
     * 排序置顶恒顶、其次 updatedAt 倒序、再 createdAt 倒序兜底。
     * @param {object[]} notes - 便签列表。
     * @param {object} [filter] - {keyword, pinnedOnly}。
     * @returns {object[]} 过滤排序后的新列表；不落存储。
     */
    function filterSortNotes(notes, filter) {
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
    function pinnedNotesOf(notes) {
      const source = Array.isArray(notes) ? notes : [];
      return source
        .filter((note) => note.pinned === true)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    /**
     * 创建便签快照 store：快照＋订阅＋同引用发布（未变不通知；HLD 5.2 规则 1）。
     * 动作依次「变更内存快照 → 持久化 → 发布」；写穿语义，持久化失败时
     * 保留内存状态并标记脏数据（HLD 5.3）。
     * @param {object} options - {adapter} 存储适配器。
     * @returns {object} store：getSnapshot／subscribe／load／createNote／
     *   updateNote／deleteNote／togglePin／importNotes。
     */
    function createNotesStore(options) {
      const adapter = options.adapter;
      const listeners = new Set();
      let snapshot = {
        sessionId: null,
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
          next.sessionId === snapshot.sessionId &&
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
          return adapter.estimateSessionBytes(notes) > CAPACITY_LIMIT_BYTES;
        } catch (_error) {
          return false;
        }
      }

      /**
       * 加载会话分区（面板打开与会话切换时各一次；HLD 5.3）。
       * 会话切换后旧结果丢弃，不跨会话缓存（HLD 5.2 规则 4）。
       * @param {string|null} sessionId - 会话标识；空值回到 idle。
       * @returns {Promise<void>} 永 reject 语义：错误进入快照 error 字段。
       */
      async function load(sessionId) {
        if (!sessionId) {
          publish({ sessionId: null, notes: [], status: 'idle', error: null, capacityWarning: false, dirty: false });
          return;
        }
        if (snapshot.sessionId === sessionId && (snapshot.status === 'ready' || snapshot.status === 'loading')) {
          return; // 同一会话已加载或加载中：不重复读取
        }
        publish({
          sessionId,
          notes: snapshot.sessionId === sessionId ? snapshot.notes : [],
          status: 'loading',
          error: null,
          capacityWarning: snapshot.capacityWarning,
          dirty: snapshot.dirty,
        });
        try {
          await adapter.readMeta(); // 版本比对与迁移入口
          const notes = await adapter.listNotes(sessionId);
          if (snapshot.sessionId !== sessionId) return; // 会话已切换：丢弃旧结果
          publish({
            sessionId,
            notes,
            status: 'ready',
            error: null,
            capacityWarning: capacityWarningFor(notes),
            dirty: false,
          });
        } catch (error) {
          if (snapshot.sessionId !== sessionId) return;
          publish({ sessionId, notes: [], status: 'error', error: reasonOf(error), capacityWarning: false, dirty: false });
        }
      }

      /** 应用新便签集并发布（ready 态）。 */
      function applyNotes(sessionId, notes) {
        publish({
          sessionId,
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
       * 新建便签（FR-003）：唯一 id、所属会话、时间戳自动填充；默认不置顶。
       * @param {string} sessionId - 会话标识。
       * @param {string} content - 纯文本内容。
       * @returns {Promise<{ok: boolean, note?: object, reason?: string}>} 结果。
       */
      async function createNote(sessionId, content) {
        const now = Date.now();
        const note = {
          id: makeNoteId(),
          sessionId,
          content: String(content == null ? '' : content),
          pinned: false,
          createdAt: now,
          updatedAt: now,
        };
        applyNotes(sessionId, snapshot.notes.concat([note]));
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
       * @param {string} sessionId - 会话标识。
       * @param {string} noteId - 便签 id。
       * @param {object} patch - {content?, pinned?}。
       * @returns {Promise<{ok: boolean, skipped?: boolean, reason?: string}>} 结果。
       */
      async function updateNote(sessionId, noteId, patch) {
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
        applyNotes(sessionId, notes);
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
       * @param {string} sessionId - 会话标识。
       * @param {string} noteId - 便签 id。
       * @returns {Promise<{ok: boolean, reason?: string}>} 结果。
       */
      async function deleteNote(sessionId, noteId) {
        const notes = snapshot.notes.filter((item) => item.id !== noteId);
        applyNotes(sessionId, notes);
        try {
          await adapter.deleteNote(sessionId, noteId);
          return { ok: true };
        } catch (error) {
          const reason = reasonOf(error);
          markPersistFailed(reason);
          return { ok: false, reason };
        }
      }

      /**
       * 切换置顶标记（FR-007）。
       * @param {string} sessionId - 会话标识。
       * @param {string} noteId - 便签 id。
       * @returns {Promise<{ok: boolean, reason?: string}>} 结果。
       */
      async function togglePin(sessionId, noteId) {
        const current = snapshot.notes.find((item) => item.id === noteId);
        if (!current) return { ok: false, reason: 'not-found' };
        return updateNote(sessionId, noteId, { pinned: current.pinned !== true });
      }

      /**
       * 导入执行（FR-013）：导入数据归属当前会话；按策略处理冲突。
       * @param {string} sessionId - 会话标识。
       * @param {object[]} importedNotes - 导入的便签列表。
       * @param {'overwrite'|'skip'} strategy - 冲突策略。
       * @returns {Promise<{ok: boolean, applied?: number, skipped?: number, reason?: string}>} 结果。
       */
      async function importNotes(sessionId, importedNotes, strategy) {
        const incoming = [];
        for (const item of Array.isArray(importedNotes) ? importedNotes : []) {
          const normalized = normalizeNote(item);
          if (normalized === null) continue;
          incoming.push({ ...normalized, sessionId }); // 归属当前会话（C-12）
        }
        const result = applyImport(snapshot.notes, incoming, strategy);
        applyNotes(sessionId, result.notes);
        try {
          await adapter.replaceNotes(sessionId, result.notes);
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
     * iconSize 非 [ICON_SIZE_MIN, ICON_SIZE_MAX] 内整数回落默认（Q-12／D-21）。
     * @param {unknown} raw - 原始值（解析对象、存储缺席或 corrupt 回落时任意值）。
     * @returns {{language: string, iconSize: number}} 规范化设置。
     */
    function normalizePrefs(raw) {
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
      return { language, iconSize };
    }

    /**
     * 创建设置快照 store（浏览器级全局，跨会话；HLD 4.3）：快照＋订阅＋同引用发布
     * （与 notesStore 同构）。动作依次「变更内存快照 → 持久化 → 发布」；写穿语义——
     * 持久化失败返回 {ok:false, reason} 由组件层提示（同 notesStore 动作模式）。
     * 读取失败（unavailable／read-failed／corrupt）保留默认，不阻断面板（HLD 5.4）。
     * @param {object} options - {adapter} 存储适配器。
     * @returns {object} store：getSnapshot／subscribe／load／set／reset。
     */
    function createPrefsStore(options) {
      const adapter = options.adapter;
      const listeners = new Set();
      let snapshot = {
        language: DEFAULT_PREFS.language,
        iconSize: DEFAULT_PREFS.iconSize,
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

      /** 同引用发布：两字段均未变时不通知下游。 */
      function publish(next) {
        if (next === snapshot) return;
        const unchanged =
          next.language === snapshot.language &&
          next.iconSize === snapshot.iconSize;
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
       * @param {object} patch - {language?, iconSize?}。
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

      /** 恢复默认（Q-12／D-21：恢复默认入口；写穿语义同 set）。 */
      async function reset() {
        return set({ language: DEFAULT_PREFS.language, iconSize: DEFAULT_PREFS.iconSize });
      }

      return { getSnapshot, subscribe, load, set, reset };
    }

    /* ========================================================================
     * 分段 4：importExport（领域模块层；FR-012、FR-013）
     * ==================================================================== */

    /**
     * 导出序列化（契约 C-11）：含 schemaVersion 的 plain JSON 文本。
     * @param {object} options - {sessionId, notes}。
     * @returns {string} JSON 文本。
     */
    function serializeExport(options) {
      const spec = options && typeof options === 'object' ? options : {};
      return JSON.stringify(
        {
          schemaVersion: SCHEMA_VERSION,
          sessionId: typeof spec.sessionId === 'string' ? spec.sessionId : '',
          exportedAt: Date.now(),
          notes: Array.isArray(spec.notes) ? spec.notes : [],
        },
        null,
        2,
      );
    }

    /**
     * 导入解析：格式异常带原因（FR-013）。
     * @param {string} text - 文件文本。
     * @returns {{ok: true, notes: object[]}|{ok: false, reason: string}} 解析结果。
     *   reason：bad-json／bad-version／no-notes／empty。
     */
    function parseImport(text) {
      if (typeof text !== 'string' || text.trim().length === 0) return { ok: false, reason: 'bad-json' };
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (_error) {
        return { ok: false, reason: 'bad-json' };
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, reason: 'bad-json' };
      // v0.1.3（AC-04／Q-11）：旧版 v1 文件可导入，其 tags 字段经规范化静默丢弃。
      if (parsed.schemaVersion !== SCHEMA_VERSION
        && !IMPORTABLE_LEGACY_VERSIONS.includes(parsed.schemaVersion)) {
        return { ok: false, reason: 'bad-version' };
      }
      if (!Array.isArray(parsed.notes)) return { ok: false, reason: 'no-notes' };
      const notes = [];
      for (const item of parsed.notes) {
        const normalized = normalizeNote(item);
        if (normalized) notes.push(normalized);
      }
      if (notes.length === 0) return { ok: false, reason: 'empty' };
      return { ok: true, notes };
    }

    /**
     * 导入预览：数量与冲突（HLD 4.3 对齐：同 id 且 updatedAt 不同才算冲突；
     * 同 id 同 updatedAt 视为同一版本，幂等，不列入冲突）。
     * 导入文件内部先按 id 去重（保留末条）再计数。
     * @param {object[]} existingNotes - 现有便签。
     * @param {object[]} importedNotes - 导入便签。
     * @returns {{total: number, conflictCount: number, conflictIds: string[]}} 预览。
     */
    function planImport(existingNotes, importedNotes) {
      const existing = Array.isArray(existingNotes) ? existingNotes : [];
      const incoming = Array.isArray(importedNotes) ? importedNotes : [];
      const existingById = new Map();
      for (const note of existing) existingById.set(note.id, note);
      // 导入文件内部重复 id：保留末条（后写覆盖先写）。
      const deduped = new Map();
      for (const note of incoming) deduped.set(note.id, note);
      const conflictIds = [];
      for (const note of deduped.values()) {
        const existingNote = existingById.get(note.id);
        if (existingNote !== undefined && existingNote.updatedAt !== note.updatedAt) {
          conflictIds.push(note.id);
        }
      }
      return { total: deduped.size, conflictCount: conflictIds.length, conflictIds };
    }

    /**
     * 导入策略执行（FR-013）：冲突判定为「同 id 且 updatedAt 不同」（HLD 4.3）。
     * 同 id 同 updatedAt 视为同一版本：幂等合入（不替换、不计冲突，两策略同效）。
     * 覆盖策略对冲突项以导入件替换；跳过策略保留本地。
     * 导入文件内部先按 id 去重（保留末条）再执行策略。
     * @param {object[]} existingNotes - 现有便签。
     * @param {object[]} importedNotes - 导入便签。
     * @param {'overwrite'|'skip'} strategy - 冲突策略。
     * @returns {{notes: object[], appliedCount: number, skippedCount: number}} 结果。
     */
    function applyImport(existingNotes, importedNotes, strategy) {
      const existing = Array.isArray(existingNotes) ? existingNotes : [];
      const incoming = Array.isArray(importedNotes) ? importedNotes : [];
      const merge = strategy === 'skip' ? 'skip' : 'overwrite';
      // 导入文件内部重复 id：保留末条（后写覆盖先写）。
      const deduped = new Map();
      for (const note of incoming) deduped.set(note.id, note);
      const byId = new Map();
      for (const note of existing) byId.set(note.id, note);
      let appliedCount = 0;
      let skippedCount = 0;
      for (const note of deduped.values()) {
        const existingNote = byId.get(note.id);
        if (existingNote === undefined) {
          byId.set(note.id, note);
          appliedCount += 1;
          continue;
        }
        if (existingNote.updatedAt === note.updatedAt) {
          // 同一版本：幂等，不替换本地也不计冲突；计入应用（无变化合入）。
          appliedCount += 1;
          continue;
        }
        // 冲突（同 id 不同 updatedAt）：覆盖以导入件替换，跳过保留本地。
        if (merge === 'overwrite') {
          byId.set(note.id, note);
          appliedCount += 1;
        } else {
          skippedCount += 1;
        }
      }
      return { notes: Array.from(byId.values()), appliedCount, skippedCount };
    }

    /* ========================================================================
     * 分段 5：sendBridge（领域模块层；FR-014，决策 D-04）
     * ==================================================================== */

    /**
     * 创建发送桥接：面板发送请求 → dock 占用组件同步的 inputActions 引用
     * → captureInsertion()＋insertText()（L1 主路径，不自动提交）。
     * insertText 返回 false 时重新 captureInsertion 重试一次；再失败报告原因。
     * @returns {object} 桥接：setActions／getActions／send。
     */
    function createSendBridge() {
      let actions = null;

      /**
       * 同步最新 inputActions 引用（dock 占用组件在渲染/effect 中调用）。
       * @param {object|null} next - InputActions 或空。
       */
      function setActions(next) {
        actions = next || null;
      }

      /** @returns {object|null} 当前引用。 */
      function getActions() {
        return actions;
      }

      /**
       * 发送便签内容到会话输入区。
       * @param {string} content - 纯文本内容。
       * @returns {{ok: boolean, reason?: string}} no-input／empty／rejected。
       */
      function send(content) {
        if (!actions || typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') {
          return { ok: false, reason: 'no-input' };
        }
        const text = String(content == null ? '' : content);
        if (text.trim().length === 0) return { ok: false, reason: 'empty' };
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const span = actions.captureInsertion();
            if (actions.insertText(text, span)) return { ok: true };
          } catch (_error) {
            // 单次异常按失败处理，进入重试或报告。
          }
        }
        return { ok: false, reason: 'rejected' };
      }

      return { setActions, getActions, send };
    }

    /* ========================================================================
     * 分段 6：uiStore 与 toast（应用壳层；非持久化）
     * ==================================================================== */

    /**
     * 创建 UI store：面板开合、当前会话标识、当前编辑对象。
     * 会话切换时当前会话写入方重置编辑对象（会话隔离，C-12）。
     * @returns {object} store：getSnapshot／subscribe／setPanelOpen／
     *   setCurrentSessionId／setActiveNoteId。
     */
    function createUiStore() {
      let state = { panelOpen: false, currentSessionId: null, activeNoteId: null };
      const listeners = new Set();

      function getSnapshot() {
        return state;
      }

      function subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      }

      function publish(next) {
        if (next === state) return;
        const unchanged =
          next.panelOpen === state.panelOpen &&
          next.currentSessionId === state.currentSessionId &&
          next.activeNoteId === state.activeNoteId;
        if (unchanged) return;
        state = next;
        for (const listener of Array.from(listeners)) {
          try {
            listener(state);
          } catch (error) {
            console.error('[dsh-note] ui listener failed', error);
          }
        }
      }

      /** 设置面板开合。 @param {boolean} open - 是否打开。 */
      function setPanelOpen(open) {
        publish({ ...state, panelOpen: open === true });
      }

      /**
       * 写入当前会话标识（由 dock 占用组件从 props.sessionId 写入）。
       * 会话变化时重置编辑对象。
       * @param {string|null} sessionId - 会话标识。
       */
      function setCurrentSessionId(sessionId) {
        const next = typeof sessionId === 'string' && sessionId.length > 0 ? sessionId : null;
        if (state.currentSessionId === next) return;
        publish({ ...state, currentSessionId: next, activeNoteId: null });
      }

      /** 设置当前编辑便签 id。 @param {string|null} noteId - 便签 id。 */
      function setActiveNoteId(noteId) {
        const next = typeof noteId === 'string' && noteId.length > 0 ? noteId : null;
        publish({ ...state, activeNoteId: next });
      }

      return { getSnapshot, subscribe, setPanelOpen, setCurrentSessionId, setActiveNoteId };
    }

    /**
     * 创建提示源：插件自身的反馈通道（成功/失败原因经 FeedbackToast 呈现）。
     * @returns {object} source：report／dismiss／getSnapshot／subscribe。
     */
    function createToastSource() {
      let state = { notice: null };
      let seq = 0;
      const listeners = new Set();

      function publish(next) {
        if (next === state) return;
        state = next;
        for (const listener of Array.from(listeners)) {
          try {
            listener(state);
          } catch (error) {
            console.error('[dsh-note] toast listener failed', error);
          }
        }
      }

      /**
       * 报告一条提示。
       * @param {'info'|'error'} level - 级别。
       * @param {string} key - 字典键。
       * @param {object} [params] - 模板参数。
       */
      function report(level, key, params) {
        seq += 1;
        publish({ notice: { level: level === 'error' ? 'error' : 'info', key, params: params || {}, seq } });
      }

      /** 关闭当前提示。 */
      function dismiss() {
        if (state.notice === null) return;
        publish({ notice: null });
      }

      function getSnapshot() {
        return state;
      }

      function subscribe(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      }

      return { report, dismiss, getSnapshot, subscribe };
    }

    /* ========================================================================
     * 运行时容器与跨组件协调（注册层在 apply 中填充）
     * ==================================================================== */

    /**
     * 运行时容器：apply 填充 locale、store 实例、prefs 与桥接；组件渲染期读取。
     * triggerElement 记录打开面板的触发元素（关闭时焦点归还，NFR-002）；
     * editorFocusRequest 标记新建后编辑区获得焦点（FR-003）。
     */
    const runtime = {
      t: null,
      locale: null,
      adapter: null,
      store: null,
      prefs: null,
      ui: null,
      bridge: null,
      toast: null,
      triggerElement: null,
      editorFocusRequest: false,
    };

    /** 订阅快照 store 并在变化时重渲染（useSyncExternalStore）。 */
    function useStoreSnapshot(store) {
      return React.useSyncExternalStore(store.subscribe, store.getSnapshot);
    }

    /**
     * 插件级语言覆盖（FR-016／裁决 1c）：返回覆盖语言（'zh'／'en'），
     * null＝跟随系统（委托宿主活动语言）。读取 prefs 快照；store 缺席返回 null。
     * @returns {string|null} 覆盖语言或 null。
     */
    function overrideLanguage() {
      if (!runtime.prefs || typeof runtime.prefs.getSnapshot !== 'function') return null;
      try {
        const language = runtime.prefs.getSnapshot().language;
        return language === 'zh' || language === 'en' ? language : null;
      } catch (_error) {
        return null;
      }
    }

    /**
     * 模板替换：{name} 占位符与 locale 服务语义一致——有参替换，
     * 无参保留占位（便于识别缺参）。
     * @param {unknown} template - 模板串。
     * @param {object} [params] - 模板参数。
     * @returns {string} 替换后文本。
     */
    function interpolateTemplate(template, params) {
      if (typeof template !== 'string') return '';
      if (!params || typeof params !== 'object') return template;
      return template.replace(/\{(\w+)\}/g, (match, name) => {
        const value = params[name];
        return value === undefined || value === null ? match : String(value);
      });
    }

    /**
     * 取翻译函数：先查插件级语言覆盖（覆盖激活时经内联字典解析，
     * 缺键回落 en——与 locale 服务 FALLBACK_LOCALE 同向）；否则优先框架
     * 注入的 t 席（locale 注册项合成），其次 locale 服务 bind；兜底回显键名。
     * @param {object} props - 组件 props。
     * @returns {(key: string, params?: object) => string} 翻译函数。
     */
    function resolveT(props) {
      const override = overrideLanguage();
      if (override !== null) {
        const dict = override === 'zh' ? DICT_ZH : DICT_EN;
        return function overrideTranslate(key, params) {
          const template = dict[key] !== undefined ? dict[key] : DICT_EN[key];
          return interpolateTemplate(template !== undefined ? template : key, params);
        };
      }
      if (props && typeof props.t === 'function') return props.t;
      if (typeof runtime.t === 'function') return runtime.t;
      return function fallbackTranslate(key) {
        return key;
      };
    }

    /** 原因码 → 存储类提示键映射。 */
    const STORAGE_TOAST_KEYS = {
      'read-failed': 'panel.storageReadFailed',
      'write-failed': 'panel.storageWriteFailed',
      'corrupt': 'panel.storageCorrupt',
      'unavailable': 'panel.storageWriteFailed',
    };

    /** 发送失败原因 → 提示键映射。 */
    const SEND_TOAST_KEYS = {
      'no-input': 'panel.sendNoInput',
      'empty': 'panel.sendEmpty',
      'rejected': 'panel.sendRejected',
    };

    /** 导入失败原因 → 提示键映射。 */
    const IMPORT_TOAST_KEYS = {
      'bad-json': 'panel.importBadJson',
      'no-notes': 'panel.importBadNotes',
      'bad-version': 'panel.importBadVersion',
      'empty': 'panel.importEmptyFile',
    };

    /** 原因码 → 本地化键。 */
    function storageToastKey(reason) {
      return STORAGE_TOAST_KEYS[reason] || 'panel.storageWriteFailed';
    }

    /** 摘要文本：内容首个非空行；空内容用本地化占位。 */
    function summarizeNote(note, t) {
      const content = String((note && note.content) || '');
      const lines = content.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length > 0) return trimmed;
      }
      return t('note.untitled');
    }

    /** 时间戳 → 本地化字符串；非法值返回空串。
     * 经 locale 服务活动语言传入 Intl；服务不可用或语言标识异常时
     * 回退浏览器默认 locale。 */
    function formatTimestamp(timestamp) {
      if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return '';
      let localeId;
      if (runtime.locale && typeof runtime.locale.getSnapshot === 'function') {
        try {
          const snapshot = runtime.locale.getSnapshot();
          if (snapshot && typeof snapshot.active === 'string' && snapshot.active.length > 0) {
            localeId = snapshot.active;
          }
        } catch (_error) {
          localeId = undefined;
        }
      }
      try {
        return localeId !== undefined
          ? new Date(timestamp).toLocaleString(localeId)
          : new Date(timestamp).toLocaleString();
      } catch (_error) {
        try {
          return new Date(timestamp).toLocaleString();
        } catch (_innerError) {
          return '';
        }
      }
    }

    /** 导出文件名（暂定规则；SRS Q-10／TBD-12 未裁决）。 */
    function exportFileName(sessionId) {
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
      const scope = typeof sessionId === 'string' && sessionId.length > 0 ? sessionId.slice(0, 8) : 'session';
      return 'dsh-note-' + scope + '-' + stamp + '.json';
    }

    /** 打开面板并记录触发元素（焦点归还来源）。 */
    function openPanelFrom(element) {
      runtime.triggerElement = element || null;
      runtime.ui.setPanelOpen(true);
    }

    /** 关闭面板并把焦点归还触发元素（NFR-002）。 */
    function closePanel() {
      runtime.ui.setPanelOpen(false);
      const element = runtime.triggerElement;
      runtime.triggerElement = null;
      if (element && typeof element.focus === 'function') {
        try {
          element.focus();
        } catch (_error) {
          // 焦点归还失败不阻断关闭；元素可能已随宿主重渲染移除。
        }
      }
    }

    /** 收集面板卡内可聚焦元素（焦点陷阱用；工厂级，避免随渲染重建）。 */
    function collectFocusables(root) {
      if (!root || typeof root.querySelectorAll !== 'function') return [];
      const nodes = root.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      return Array.from(nodes).filter((node) => node.offsetWidth > 0 || node.offsetHeight > 0 || node === document.activeElement);
    }

    /**
     * Tab 焦点陷阱：在卡内首末元素间循环（NFR-002）。
     * 焦点位于面板根节点（tabIndex -1）或卡外时（如打开后首次 Shift+Tab），
     * 视同首/末位并拦截，防止逃逸出面板。
     */
    function trapTab(event, root) {
      const items = collectFocusables(root);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const activeIndex = items.indexOf(active);
      if (event.shiftKey) {
        // 卡在末位、首位或卡外（activeIndex -1，如面板根节点）：环回到末位。
        if (activeIndex <= 0) {
          event.preventDefault();
          last.focus();
        }
      } else if (activeIndex === -1 || active === last) {
        // 卡外（含面板根节点）或末位：环回到首位。
        event.preventDefault();
        first.focus();
      }
    }

    /** 发送便签内容到对话（L1 主路径），并经提示源报告结果（FR-014）。 */
    function sendNoteToConversation(note) {
      const result = runtime.bridge.send(note ? note.content : '');
      if (result.ok) {
        runtime.toast.report('info', 'panel.sendOk');
      } else {
        runtime.toast.report('error', SEND_TOAST_KEYS[result.reason] || 'panel.sendRejected');
      }
    }

    /* ========================================================================
     * 分段 7：公共组件（自绘，类名前缀 dn-；HLD 4.4）
     * 参照宿主 primitives 的交互模式复制并改名，不 require 宿主 Client 包（R-07）。
     * ==================================================================== */

    /**
     * 插件样式：以组件内 style 元素渲染，卸载即移除（HLD 3 样式方案）。
     * 颜色仅引用 --dsw-alias-* 主题令牌（R-08）。
     */
    const PLUGIN_CSS = [
      '.dn-button,.dn-icon-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;',
      'border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);',
      'color:var(--dsw-alias-label-primary);border-radius:6px;padding:4px 10px;',
      'font-size:12px;line-height:18px;cursor:pointer;font-family:inherit;}',
      '.dn-button:hover,.dn-icon-button:hover{background:var(--dsw-alias-interactive-bg-hover);}',
      '.dn-button:disabled,.dn-icon-button:disabled{opacity:0.5;cursor:default;}',
      '.dn-button:focus-visible,.dn-icon-button:focus-visible,.dn-input:focus-visible,',
      '.dn-textarea:focus-visible,.dn-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.dn-button-primary{background:var(--dsw-alias-button-primary-fill);',
      'border-color:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-on-color);}',
      '.dn-button-primary:hover{background:var(--dsw-alias-button-primary-hover);}',
      '.dn-icon-button{padding:4px;width:26px;height:26px;}',
      '.dn-icon-danger{color:var(--dsw-alias-label-error);}',
      '.dn-input,.dn-textarea{width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);',
      'font-size:12px;padding:6px 8px;font-family:inherit;}',
      '.dn-textarea{resize:vertical;}',
      '.dn-switch{display:inline-flex;align-items:center;gap:6px;background:transparent;border:none;',
      'cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;padding:2px;font-family:inherit;}',
      '.dn-switch-track{width:28px;height:16px;border-radius:8px;background:var(--dsw-alias-bg-layer-3);',
      'border:1px solid var(--dsw-alias-border-l2);position:relative;flex:none;}',
      '.dn-switch-thumb{position:absolute;top:1px;left:1px;width:12px;height:12px;border-radius:50%;',
      'background:var(--dsw-alias-label-tertiary);}',
      '.dn-switch-on{color:var(--dsw-alias-label-primary);}',
      '.dn-switch-on .dn-switch-track{background:var(--dsw-alias-brand-primary);',
      'border-color:var(--dsw-alias-brand-primary);}',
      '.dn-switch-on .dn-switch-thumb{left:13px;background:var(--dsw-alias-label-on-color);}',
      '.dn-panel-root{position:fixed;inset:0;pointer-events:auto;z-index:60;}',
      '.dn-panel-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);}',
      '.dn-panel-card{position:absolute;right:16px;bottom:16px;width:380px;max-height:72vh;',
      'display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-3);',
      'border:1px solid var(--dsw-alias-border-l2);border-radius:10px;overflow:hidden;}',
      '.dn-panel-header{display:flex;align-items:center;justify-content:space-between;gap:8px;',
      'padding:10px 12px;border-bottom:1px solid var(--dsw-alias-separator-primary);}',
      '.dn-panel-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}',
      '.dn-panel-toolbar{display:flex;gap:6px;padding:8px 12px;flex-wrap:wrap;',
      'border-bottom:1px solid var(--dsw-alias-separator-primary);align-items:center;}',
      '.dn-panel-search{padding:8px 12px 0;}',
      '.dn-panel-filters{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 12px;}',
      '.dn-panel-body{flex:1;min-height:0;overflow-y:auto;position:relative;}',
      '.dn-note-list{display:flex;flex-direction:column;}',
      '.dn-row{display:flex;align-items:center;gap:6px;padding:6px 12px;',
      'border-bottom:1px solid var(--dsw-alias-separator-primary);}',
      '.dn-row-select{accent-color:var(--dsw-alias-brand-primary);flex:none;cursor:pointer;}',
      '.dn-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;background:transparent;',
      'border:none;text-align:left;cursor:pointer;color:inherit;padding:2px;font-family:inherit;}',
      '.dn-row-summary{font-size:12px;color:var(--dsw-alias-label-primary);white-space:nowrap;',
      'overflow:hidden;text-overflow:ellipsis;}',
      '.dn-row-meta{font-size:11px;color:var(--dsw-alias-label-tertiary);display:flex;gap:6px;align-items:center;flex-wrap:wrap;}',
      '.dn-row-pin{color:var(--dsw-alias-brand-primary);display:inline-flex;}',
      '.dn-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px 16px;text-align:center;}',
      '.dn-empty-title{font-size:13px;color:var(--dsw-alias-label-primary);}',
      '.dn-empty-body{font-size:12px;color:var(--dsw-alias-label-tertiary);}',
      '.dn-state{padding:20px 12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary);',
      'display:flex;flex-direction:column;gap:8px;align-items:center;}',
      '.dn-state-error{color:var(--dsw-alias-label-error);}',
      '.dn-editor{border-top:1px solid var(--dsw-alias-separator-primary);padding:10px 12px;',
      'display:flex;flex-direction:column;gap:8px;}',
      '.dn-editor-actions{display:flex;gap:6px;align-items:center;}',
      '.dn-editor-spacer{flex:1;}',
      '.dn-import-preview{margin:8px 12px;padding:8px;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:8px;background:var(--dsw-alias-bg-layer-1);font-size:12px;',
      'color:var(--dsw-alias-label-secondary);display:flex;flex-direction:column;gap:6px;}',
      '.dn-import-preview-actions{display:flex;gap:6px;flex-wrap:wrap;}',
      '.dn-toast{position:absolute;left:12px;right:12px;bottom:12px;display:flex;align-items:center;gap:8px;',
      'border:1px solid var(--dsw-alias-border-l2);border-left:3px solid var(--dsw-alias-state-success-primary);',
      'background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;',
      'padding:8px 10px;font-size:12px;z-index:70;pointer-events:auto;}',
      '.dn-toast-error{border-left-color:var(--dsw-alias-state-error-primary);}',
      '.dn-toast-fixed{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;max-width:420px;}',
      '.dn-toast-text{flex:1;}',
      '.dn-toast-close{border:none;background:transparent;color:var(--dsw-alias-label-tertiary);',
      'cursor:pointer;padding:0 2px;font-size:13px;line-height:1;}',
      '.dn-entry{display:inline-flex;align-items:center;}',
      // 纯图标入口（AC-03）：无文本子件；无边框形态（v0.1.3 优化）——透明背景，
      // hover／打开态以背景与品牌色高亮；打开态 aria-expanded 同步（无障碍不受影响）。
      '.dn-entry-button{display:inline-flex;align-items:center;border:none;background:transparent;',
      'color:var(--dsw-alias-label-secondary);border-radius:6px;',
      'padding:3px 6px;font-size:12px;cursor:pointer;font-family:inherit;}',
      '.dn-entry-button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}',
      '.dn-entry-button-open{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-brand-primary);}',
      '.dn-entry-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}',
      '.dn-pinned-strip{display:flex;gap:6px;overflow-x:auto;max-width:100%;padding:2px 0;}',
      '.dn-pinned-item{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:6px;background:var(--dsw-alias-bg-layer-1);max-width:220px;flex:none;}',
      '.dn-pinned-open{display:flex;align-items:center;gap:4px;background:transparent;border:none;',
      'color:var(--dsw-alias-label-primary);font-size:12px;padding:3px 4px 3px 8px;cursor:pointer;',
      'min-width:0;font-family:inherit;}',
      '.dn-pinned-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px;}',
      '.dn-pinned-send{background:transparent;border:none;color:var(--dsw-alias-label-tertiary);',
      'cursor:pointer;padding:3px 6px;display:inline-flex;}',
      '.dn-pinned-send:hover{color:var(--dsw-alias-label-primary);}',
      '.dn-tooltip-wrap{position:relative;display:inline-flex;}',
      '.dn-tooltip{display:none;position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);',
      'white-space:nowrap;background:var(--dsw-alias-bg-layer-4);color:var(--dsw-alias-label-primary);',
      'border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:3px 8px;font-size:11px;',
      'z-index:80;pointer-events:none;}',
      '.dn-tooltip-wrap:hover .dn-tooltip,.dn-tooltip-wrap:focus-within .dn-tooltip{display:block;}',
      '.dn-confirm-root{position:absolute;inset:0;pointer-events:auto;z-index:80;}',
      '.dn-confirm-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-2);}',
      '.dn-confirm-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);',
      'width:300px;max-width:calc(100vw - 32px);background:var(--dsw-alias-bg-layer-3);',
      'border:1px solid var(--dsw-alias-border-l2);border-radius:10px;padding:14px;',
      'display:flex;flex-direction:column;gap:10px;}',
      '.dn-confirm-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}',
      '.dn-confirm-body{font-size:12px;color:var(--dsw-alias-label-secondary);margin:0;}',
      '.dn-confirm-actions{display:flex;gap:6px;justify-content:flex-end;}',
      '.dn-unsaved-dot{display:inline-block;width:6px;height:6px;border-radius:50%;',
      'background:var(--dsw-alias-state-warn-primary);flex:none;}',
      '.dn-import-conflicts{margin:0;padding-left:16px;font-size:11px;',
      'color:var(--dsw-alias-label-tertiary);}',
      '.dn-import-conflicts li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px;}',
      // 选项区（v0.2.0 FR-015～FR-017）：语言三态、图标大小与恢复默认。
      '.dn-options{display:flex;flex-direction:column;gap:14px;padding:12px;overflow-y:auto;}',
      '.dn-options-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}',
      '.dn-options-group{display:flex;flex-direction:column;gap:6px;}',
      // 设置项单行化（D-25）：标签与控件同行。
      '.dn-options-row{display:flex;align-items:center;gap:6px;}',
      '.dn-options-label{font-size:12px;color:var(--dsw-alias-label-secondary);flex:none;}',
      '.dn-options-select{flex:1;min-width:0;}',
      '.dn-input.dn-options-size-input{width:76px;flex:none;}',
      '.dn-options-hint{font-size:11px;color:var(--dsw-alias-label-error);}',
      '.dn-options-hint-unit{font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;}',
    ].join('');

    /** 样式元素组件：随组件卸载移除。 */
    function PluginStyles() {
      return h('style', null, PLUGIN_CSS);
    }

    /**
     * 通用按钮：点击与键盘激活（原生 button 具备 Enter/Space），aria-label 经 locale。
     * @param {object} props - {label, onClick, variant, disabled, title, children, ref}。
     */
    function Button(props) {
      const spec = props || {};
      const className = 'dn-button' + (spec.variant === 'primary' ? ' dn-button-primary' : '') + (spec.className ? ' ' + spec.className : '');
      return h('button', {
        type: 'button',
        className,
        ref: spec.ref,
        onClick: spec.onClick,
        disabled: spec.disabled === true,
        title: spec.title,
        'aria-label': spec.label,
      }, spec.children != null ? spec.children : spec.label);
    }

    /**
     * 图标按钮：图标子件＋aria-label（NFR-002）。
     * @param {object} props - {label, onClick, disabled, children}。
     */
    function IconButton(props) {
      const spec = props || {};
      return h('button', {
        type: 'button',
        className: 'dn-icon-button' + (spec.danger === true ? ' dn-icon-danger' : ''),
        onClick: spec.onClick,
        disabled: spec.disabled === true,
        'aria-label': spec.label,
        'aria-pressed': spec.pressed == null ? undefined : spec.pressed ? 'true' : 'false',
        title: spec.label,
      }, spec.children);
    }

    /**
     * 文本输入（纯文本；焦点环经 CSS）。
     * @param {object} props - {value, onChange, placeholder, label, maxLength, onKeyDown}。
     */
    function TextInput(props) {
      const spec = props || {};
      return h('input', {
        type: 'text',
        className: 'dn-input',
        value: spec.value,
        onChange: spec.onChange,
        onKeyDown: spec.onKeyDown,
        placeholder: spec.placeholder,
        'aria-label': spec.label,
        maxLength: spec.maxLength,
      });
    }

    /**
     * 多行文本输入（便签纯文本编辑，C-04）。
     * @param {object} props - {ref, value, onChange, placeholder, label, rows}。
     */
    function TextArea(props) {
      const spec = props || {};
      return h('textarea', {
        ref: spec.ref,
        className: 'dn-textarea',
        value: spec.value,
        onChange: spec.onChange,
        placeholder: spec.placeholder,
        'aria-label': spec.label,
        rows: spec.rows || 5,
      });
    }

    /**
     * 开关控件：role="switch"＋aria-checked（宿主 Switch 惯例；NFR-002）。
     * @param {object} props - {checked, label, onChange}。
     */
    function Switch(props) {
      const spec = props || {};
      const checked = spec.checked === true;
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        className: 'dn-switch' + (checked ? ' dn-switch-on' : ''),
        onClick: spec.onChange,
        'aria-label': spec.label,
        title: spec.label,
      },
        h('span', { className: 'dn-switch-track', 'aria-hidden': 'true' },
          h('span', { className: 'dn-switch-thumb' })),
        h('span', null, spec.label));
    }

    /**
     * 提示气泡：悬停与聚焦展示（宿主 Tooltip 放置惯例；CSS 驱动）。
     * @param {object} props - {text, children}。
     */
    function Tooltip(props) {
      const spec = props || {};
      return h('span', { className: 'dn-tooltip-wrap' },
        spec.children,
        h('span', { className: 'dn-tooltip', role: 'tooltip' }, spec.text));
    }

    /**
     * 空态引导：标题、正文与可选动作（FR-006、FR-009 空结果引导）。
     * @param {object} props - {title, body, action}。
     */
    function EmptyState(props) {
      const spec = props || {};
      return h('div', { className: 'dn-empty' },
        h('div', { className: 'dn-empty-title' }, spec.title),
        h('div', { className: 'dn-empty-body' }, spec.body),
        spec.action != null ? spec.action : null);
    }

    /**
     * 反馈提示条：成功与失败反馈，自动消失并可手动关闭（NFR-005）。
     * variant 'panel' 为面板内嵌；'fixed' 为视口固定（经宿主 portal 挂载）。
     * @param {object} props - {toast, t, variant}。
     */
    function FeedbackToast(props) {
      const spec = props || {};
      const state = useStoreSnapshot(spec.toast);
      const notice = state.notice;
      // 自动消失：提示序号变化时重置计时器；卸载即清理。
      const seq = notice ? notice.seq : 0;
      React.useEffect(() => {
        if (seq === 0) return undefined;
        const timer = window.setTimeout(() => {
          spec.toast.dismiss();
        }, TOAST_DISMISS_MS);
        return () => {
          window.clearTimeout(timer);
        };
      }, [seq]);
      if (!notice) return null;
      return h('div', {
        className: 'dn-toast'
          + (spec.variant === 'fixed' ? ' dn-toast-fixed' : '')
          + (notice.level === 'error' ? ' dn-toast-error' : ''),
        role: notice.level === 'error' ? 'alert' : 'status',
      },
        h('span', { className: 'dn-toast-text' }, spec.t(notice.key, notice.params)),
        h('button', {
          type: 'button',
          className: 'dn-toast-close',
          'aria-label': spec.t('panel.toastDismiss'),
          onClick: () => spec.toast.dismiss(),
        }, '\u00d7'));
    }

    /**
     * 数字输入控件（FR-017；HLD 4.4）：失焦或 Enter 提交；合法值（整数且在
     * [min, max] 内）经 onCommit 上报；非法值经 onInvalid 上报（内联提示形态
     * Q-12／D-21）且草稿回落当前值。草稿随外部值同步（恢复默认等）。
     * @param {object} props - {value, min, max, label, onCommit, onInvalid}。
     */
    function NumberInputField(props) {
      const spec = props || {};
      const [draft, setDraft] = React.useState(String(spec.value));
      // 草稿与外部值同步（恢复默认、外部变更；HLD 5.2 单向数据流）。
      React.useEffect(() => {
        setDraft(String(spec.value));
      }, [spec.value]);
      /** 提交：解析并范围校验；合法 → onCommit(number)，非法 → onInvalid(raw) 并回落草稿。 */
      function commit() {
        const raw = String(draft == null ? '' : draft).trim();
        const parsed = Number(raw);
        const min = typeof spec.min === 'number' ? spec.min : ICON_SIZE_MIN;
        const max = typeof spec.max === 'number' ? spec.max : ICON_SIZE_MAX;
        const valid = raw !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max;
        if (valid) {
          spec.onCommit(parsed);
        } else {
          if (typeof spec.onInvalid === 'function') spec.onInvalid(raw);
          setDraft(String(spec.value));
        }
      }
      return h('input', {
        type: 'number',
        className: 'dn-input dn-options-size-input',
        value: draft,
        min: spec.min,
        max: spec.max,
        step: 1,
        'aria-label': spec.label,
        onChange: (event) => setDraft(event.currentTarget.value),
        onBlur: commit,
        onKeyDown: (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
        },
      });
    }

    /**
     * 选项视图（FR-015～FR-017；HLD 4.4）：语言三态、图标大小与恢复默认。
     * 设置提交即生效（D-09 自动保存语义的延伸）；非法值回落并内联提示（Q-12／D-21）。
     * 语言选项标签以所代表语言书写（DSH locale 服务内建标签同体例）。
     * @param {object} props - {t, prefs, onSet, onRestore}。
     */
    function OptionsView(props) {
      const spec = props || {};
      const t = spec.t;
      const prefs = spec.prefs && typeof spec.prefs === 'object' ? spec.prefs : DEFAULT_PREFS;
      const [sizeHint, setSizeHint] = React.useState(null);
      const language = typeof prefs.language === 'string' ? prefs.language : DEFAULT_PREFS.language;
      const iconSize = typeof prefs.iconSize === 'number' ? prefs.iconSize : DEFAULT_PREFS.iconSize;
      // 语言三态（裁决 3a）：选项标签为所代表语言的自名（中文／English）。
      const languageOptions = [
        { value: 'auto', label: t('options.languageAuto') },
        { value: 'zh', label: t('options.languageZh') },
        { value: 'en', label: t('options.languageEn') },
      ];
      return h('div', { className: 'dn-options', role: 'group', 'aria-label': t('options.title') },
        h('h3', { className: 'dn-options-title' }, t('options.title')),
        // 语言组（FR-016；D-24 下拉、D-25 标签与控件同行）：三态选项，选择即提交；
        // 覆盖范围仅插件 UI（裁决 1c）。原生 select 自带键盘可达与列表语义。
        h('div', { className: 'dn-options-row' },
          h('span', { className: 'dn-options-label' }, t('options.language')),
          h('select', {
            className: 'dn-input dn-options-select',
            value: language,
            'aria-label': t('options.language'),
            onChange: (event) => {
              setSizeHint(null);
              spec.onSet({ language: event.currentTarget.value });
            },
          },
            languageOptions.map((option) => h('option', { key: option.value, value: option.value }, option.label)))),
        // 图标大小组（FR-017；D-25 标签与输入行同行）：数字输入；非法值回落默认
        // 并内联提示（Q-12／D-21）；恢复默认按钮与该设置同行（D-24 修订；写穿语义同 set）。
        h('div', { className: 'dn-options-group' },
          h('div', { className: 'dn-options-row' },
            h('span', { className: 'dn-options-label' }, t('options.iconSize')),
            h(NumberInputField, {
              value: iconSize,
              min: ICON_SIZE_MIN,
              max: ICON_SIZE_MAX,
              label: t('options.iconSize'),
              onCommit: (value) => {
                setSizeHint(null);
                spec.onSet({ iconSize: value });
              },
              onInvalid: () => {
                setSizeHint(t('options.iconSizeInvalid', { size: DEFAULT_PREFS.iconSize }));
              },
            }),
            h('span', { className: 'dn-options-hint-unit' },
              t('options.iconSizeHint', { min: ICON_SIZE_MIN, max: ICON_SIZE_MAX })),
            h(Button, {
              label: t('options.restoreDefaults'),
              onClick: () => {
                setSizeHint(null);
                spec.onRestore();
              },
            })),
          sizeHint != null
            ? h('span', { className: 'dn-options-hint', role: 'status' }, sizeHint)
            : null));
    }

    /**
     * 浮层面板壳：遮罩、dialog 语义、焦点陷阱容器（宿主 Modal 惯例改 dn- 前缀）。
     * 关闭态渲染空节点（契约 C-16）；根节点声明 pointer-events（C-16）。
     * overlay 槽为卡之上的根级叠加层（轻确认对话框等；AC-01）。
     * headerActions 为 header 右侧、关闭钮左侧的附加动作区（选项区入口，v0.2.0）。
     * @param {object} props - {open, onClose, title, closeLabel, headerActions, children, overlay, rootRef, cardRef, onKeyDown}。
     */
    function Panel(props) {
      const spec = props || {};
      if (spec.open !== true) return null;
      return h('div', { className: 'dn-panel-root', ref: spec.rootRef, tabIndex: -1, onKeyDown: spec.onKeyDown },
        h(PluginStyles),
        h('div', { className: 'dn-panel-mask', 'aria-hidden': 'true', onClick: spec.onClose }),
        h('section', {
          ref: spec.cardRef,
          className: 'dn-panel-card',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': spec.title,
        },
          h('div', { className: 'dn-panel-header' },
            h('h2', { className: 'dn-panel-title' }, spec.title),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px' } },
              spec.headerActions != null ? spec.headerActions : null,
              h(IconButton, { label: spec.closeLabel, onClick: spec.onClose }, h(CloseGlyphIcon, { size: 13 })))),
          spec.children != null ? spec.children : null),
        spec.overlay != null ? spec.overlay : null);
    }

    /**
     * 轻确认对话框（AC-01／D-08）：宿主 Modal 惯例——打开即焦点入框（默认落在
     * 取消按钮）、Escape 取消、Tab 焦点陷阱限于框内；遮罩点击取消。
     * 确认/取消后的焦点归还由调用方经触发元素执行（restoreDeleteFocus）。
     * role="alertdialog"。
     * @param {object} props - {title, body, confirmLabel, cancelLabel, onConfirm, onCancel}。
     */
    function ConfirmDialog(props) {
      const spec = props || {};
      const cardRef = React.useRef(null);
      const cancelRef = React.useRef(null);
      // 打开即焦点入框：默认落在取消按钮（保守默认，防误确认）。
      React.useEffect(() => {
        if (cancelRef.current) cancelRef.current.focus();
      }, []);
      function handleKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          spec.onCancel();
          return;
        }
        if (event.key === 'Tab') {
          // 阻断冒泡至面板根键盘处理，避免双重陷阱。
          event.stopPropagation();
          trapTab(event, cardRef.current);
        }
      }
      return h('div', { className: 'dn-confirm-root', tabIndex: -1, onKeyDown: handleKeyDown },
        h('div', { className: 'dn-confirm-mask', 'aria-hidden': 'true', onClick: spec.onCancel }),
        h('section', {
          ref: cardRef,
          className: 'dn-confirm-card',
          role: 'alertdialog',
          'aria-modal': 'true',
          'aria-label': spec.title,
        },
          h('h3', { className: 'dn-confirm-title' }, spec.title),
          h('p', { className: 'dn-confirm-body' }, spec.body),
          h('div', { className: 'dn-confirm-actions' },
            h(Button, { ref: cancelRef, label: spec.cancelLabel, onClick: spec.onCancel }),
            h(Button, { variant: 'primary', label: spec.confirmLabel, onClick: spec.onConfirm }),
          ),
        ),
      );
    }

    /* ---- 图标字形（内联 SVG，继承 currentColor） ---- */

    /**
     * 便签品牌字形：内联 icon.svg  artwork（与插件清单图标同形，v0.1.3 优化）。
     * 装饰元素，自有色板——R-08 豁免在 icon.svg 源注释声明，此处同步标注；
     * 与 icon.svg 为同源双写：改其一须同步其二（图标路径为唯一事实源）。
     * @param {object} props - {size} 渲染宽高（像素）。
     */
    function NoteBrandIcon(props) {
      const size = (props && props.size) || 14;
      return h('svg', {
        viewBox: '0 0 64 64', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M12 6h34a4 4 0 0 1 4 4v32L36 58H12a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z', fill: '#ffd666' }),
        h('path', { d: 'M50 42 36 58V42z', fill: '#f0b429' }),
        h('path', { d: 'M18 20h22M18 28h22M18 36h13', fill: 'none', stroke: '#8c6d1f', strokeWidth: 3, strokeLinecap: 'round' }));
    }

    /** 置顶字形。 */
    function PinGlyphIcon(props) {
      const size = (props && props.size) || 13;
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M8 1.5v5.5M5.5 7h5l-1 4.5h-3zM8 11.5V14.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    /** 发送字形。 */
    function SendGlyphIcon(props) {
      const size = (props && props.size) || 13;
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M2 8l12-5.5-4.5 11.5-2.5-4.2z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }));
    }

    /** 关闭字形。 */
    function CloseGlyphIcon(props) {
      const size = (props && props.size) || 13;
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M4 4l8 8M12 4l-8 8', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }

    /** 删除字形。 */
    function TrashGlyphIcon(props) {
      const size = (props && props.size) || 13;
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M3 4.5h10M6.5 4.5V2.5h3v2M5 4.5l0.8 9h4.4l0.8-9', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    /**
     * 设置字形（选项区入口按钮，v0.2.0 FR-015）：齿轮，继承 currentColor
     * （与其余字形同体例；非颜色字面量，R-08 不适用）。
     */
    function SettingsGlyphIcon(props) {
      const size = (props && props.size) || 14;
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', {
          d: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61L19.14 12.94zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
          fill: 'currentColor',
        }));
    }

    /* ========================================================================
     * 分段 8：业务组件（HLD 4.2 渲染面）
     * ==================================================================== */

    /**
     * 列表行（FR-006）：选择、打开编辑、置顶、发送、删除。
     * onDelete 携带触发元素（删除轻确认的焦点归还来源，AC-01）。
     * @param {object} props - {note, t, selected, onSelect, onOpen, onTogglePin,
     *   onDelete(noteId, triggerElement), onSend}。
     */
    function ListRow(props) {
      const spec = props || {};
      const note = spec.note;
      const t = spec.t;
      return h('div', { className: 'dn-row', role: 'listitem' },
        h('input', {
          type: 'checkbox',
          className: 'dn-row-select',
          checked: spec.selected === true,
          onChange: () => spec.onSelect(note.id),
          'aria-label': t('panel.rowSelect'),
        }),
        h('button', {
          type: 'button',
          className: 'dn-row-main',
          onClick: () => spec.onOpen(note.id),
        },
          h('span', { className: 'dn-row-summary' }, summarizeNote(note, t)),
          h('span', { className: 'dn-row-meta' },
            note.pinned === true ? h('span', { className: 'dn-row-pin', title: t('panel.rowPin') }, h(PinGlyphIcon, { size: 11 })) : null,
            h('span', null, formatTimestamp(note.updatedAt)))),
        h(IconButton, {
          label: note.pinned === true ? t('panel.rowUnpin') : t('panel.rowPin'),
          pressed: note.pinned === true,
          onClick: () => spec.onTogglePin(note.id),
        }, h(PinGlyphIcon, { size: 13 })),
        h(IconButton, {
          label: t('panel.rowSend'),
          onClick: () => spec.onSend(note),
        }, h(SendGlyphIcon, { size: 13 })),
        h(IconButton, {
          label: t('panel.rowDelete'),
          danger: true,
          onClick: (event) => spec.onDelete(note.id, event.currentTarget),
        }, h(TrashGlyphIcon, { size: 13 })));
    }

    /**
     * 便签编辑区（FR-004、FR-007、FR-014；FR-011 标签随 v0.1.3／AC-04 移除）：
     * 纯文本编辑、置顶开关、删除/发送/保存。保存时机为编辑防抖自动持久化
     * （AC-02／D-09）；hasUnsaved 时保存钮显示未保存指示（圆点＋aria 文本）。
     * 发送所见即所得：onSend 由调用方以当前草稿内容执行（UX-001）。
     * @param {object} props - {note, draft, hasUnsaved, t, onDraftChange,
     *   onTogglePin, onSave, onDelete, onSend, onClose}。
     */
    function NoteEditor(props) {
      const spec = props || {};
      const t = spec.t;
      const areaRef = React.useRef(null);
      // 新建路径：编辑区获得焦点（FR-003）；打开既有便签时焦点留在面板内。
      React.useEffect(() => {
        if (runtime.editorFocusRequest && areaRef.current) {
          runtime.editorFocusRequest = false;
          areaRef.current.focus();
        }
      }, []);
      const hasUnsaved = spec.hasUnsaved === true;
      return h('div', { className: 'dn-editor' },
        h(TextArea, {
          ref: areaRef,
          value: spec.draft,
          onChange: spec.onDraftChange,
          placeholder: t('panel.editorPlaceholder'),
          label: t('panel.editorLabel'),
          rows: 5,
        }),
        h('div', { className: 'dn-editor-actions' },
          h(Switch, {
            checked: spec.note && spec.note.pinned === true,
            label: t('panel.pin'),
            onChange: spec.onTogglePin,
          }),
          h('span', { className: 'dn-editor-spacer' }),
          h(Button, { label: t('panel.delete'), onClick: spec.onDelete }),
          h(Button, { label: t('panel.rowSend'), onClick: spec.onSend }),
          h(Button, {
            variant: 'primary',
            label: hasUnsaved ? t('panel.saveUnsaved') : t('panel.save'),
            onClick: spec.onSave,
            // 未保存指示：可见圆点（aria-hidden）＋aria 文本区分（AC-02）。
            children: hasUnsaved
              ? [h('span', { key: 'unsaved-dot', className: 'dn-unsaved-dot', 'aria-hidden': 'true' }), t('panel.save')]
              : null,
          }),
          h(IconButton, { label: t('panel.closeEditor'), onClick: spec.onClose }, h(CloseGlyphIcon, { size: 13 }))));
    }

    /**
     * 工具行入口（FR-001 修订，v0.1.3／AC-03）：管理面板唯一入口，纯图标形态；
     * 同步当前会话与 inputActions 引用。
     * @param {object} props - 槽位标准 props：{sessionId, inputActions, t, useDocumentPortal}。
     */
    function NoteEntryButton(props) {
      const spec = props || {};
      const t = resolveT(spec);
      const ui = runtime.ui;
      const uiState = useStoreSnapshot(ui);
      // 设置订阅（FR-016／FR-017）：图标大小即生效；语言覆盖触发重渲染（resolveT 调用时读快照）。
      const prefsState = useStoreSnapshot(runtime.prefs);
      const iconSize = prefsState && Number.isInteger(prefsState.iconSize)
        ? prefsState.iconSize
        : DEFAULT_PREFS.iconSize;
      const sessionId = typeof spec.sessionId === 'string' ? spec.sessionId : null;
      const inputActions = spec.inputActions || null;
      // 当前会话写入 uiStore 并加载分区（HLD 5.2 规则 4：会话切换重载）。
      React.useEffect(() => {
        if (sessionId) {
          ui.setCurrentSessionId(sessionId);
          runtime.store.load(sessionId);
        }
      }, [sessionId]);
      // 最新 inputActions 引用同步进发送桥（决策 D-04 主路径）。
      React.useEffect(() => {
        runtime.bridge.setActions(inputActions);
      }, [inputActions]);
      const open = uiState.panelOpen === true;
      // 面板关闭态的提示条经宿主 portal 机制挂载（R-09：宿主 portal 不计为直接追加）。
      const Portal = typeof spec.useDocumentPortal === 'function' ? spec.useDocumentPortal() : null;
      const toastNode = open ? null : h(FeedbackToast, { toast: runtime.toast, t, variant: 'fixed' });
      return h('div', { className: 'dn-entry' },
        h(PluginStyles),
        h('button', {
          type: 'button',
          className: 'dn-entry-button' + (open ? ' dn-entry-button-open' : ''),
          'aria-expanded': open ? 'true' : 'false',
          'aria-label': t('entry.label'),
          title: t('entry.tooltip'),
          onClick: (event) => {
            if (open) closePanel();
            else openPanelFrom(event.currentTarget);
          },
        },
          // 纯图标（AC-03）：无障碍名称经 aria-label 承载，不再内联可见文本；
          // 品牌字形（v0.1.3 优化）：与插件图标同形，状态高亮由按钮背景承载；
          // 尺寸可配（FR-017）：读设置快照，默认 20（v0.1.3 终态值）。
          h(NoteBrandIcon, { size: iconSize })),
        toastNode != null ? (Portal != null ? h(Portal, null, toastNode) : toastNode) : null);
    }

    /**
     * 置顶快捷条（FR-008）：呈现置顶便签摘要；点击打开便签，另备发送入口。
     * 展示上限为暂定值（SRS Q-07／TBD-09）；空置顶态渲染空节点。
     * @param {object} props - 槽位标准 props：{sessionId, inputActions, t}。
     */
    function PinnedStrip(props) {
      const spec = props || {};
      const t = resolveT(spec);
      const ui = runtime.ui;
      const notesState = useStoreSnapshot(runtime.store);
      // 设置订阅（FR-016）：语言覆盖触发重渲染（值不用，仅重渲染触发）。
      useStoreSnapshot(runtime.prefs);
      const sessionId = typeof spec.sessionId === 'string' ? spec.sessionId : null;
      const inputActions = spec.inputActions || null;
      React.useEffect(() => {
        if (sessionId) ui.setCurrentSessionId(sessionId);
      }, [sessionId]);
      // 与入口组件互为备份的 inputActions 同步（任一占用组件在渲染/effect 写入；AC-03）。
      React.useEffect(() => {
        runtime.bridge.setActions(inputActions);
      }, [inputActions]);
      const pinned = pinnedNotesOf(notesState.notes).slice(0, PINNED_STRIP_LIMIT);
      if (pinned.length === 0) return null;
      return h('div', { className: 'dn-pinned-strip', role: 'list', 'aria-label': t('strip.label') },
        h(PluginStyles),
        pinned.map((note) => h('div', { className: 'dn-pinned-item', key: note.id, role: 'listitem' },
          h('button', {
            type: 'button',
            className: 'dn-pinned-open',
            title: summarizeNote(note, t),
            onClick: (event) => {
              openPanelFrom(event.currentTarget);
              ui.setActiveNoteId(note.id);
            },
          }, h('span', { className: 'dn-pinned-text' }, summarizeNote(note, t))),
          h('button', {
            type: 'button',
            className: 'dn-pinned-send',
            'aria-label': t('panel.rowSend'),
            title: t('panel.rowSend'),
            onClick: () => sendNoteToConversation(note),
          }, h(SendGlyphIcon, { size: 13 })),
        )),
      );
    }

    /**
     * 浮层管理面板（FR-002～FR-014 主视图）：注册于 shell.overlay。
     * 关闭态渲染空节点（C-16）；打开态根节点声明 pointer-events（C-16）；
     * 会话标识取自 uiStore（由入口／快捷条占用组件写入；shell.overlay 无输入类 props）。
     * 自动保存（AC-02／D-09）：编辑防抖持久化、切换/收起/关闭落盘、
     * 空便签弃用清理、未保存指示、内容未变跳过更新。
     * 删除轻确认（AC-01／D-08）：ConfirmDialog 叠加层，焦点管理与归还。
     * @param {object} props - 槽位标准 props：{t}。
     */
    function NotePanel(props) {
      const spec = props || {};
      const t = resolveT(spec);
      const ui = runtime.ui;
      const store = runtime.store;
      const toast = runtime.toast;
      const uiState = useStoreSnapshot(ui);
      const notesState = useStoreSnapshot(store);
      // 设置订阅（FR-015～FR-017）：语言覆盖触发面板重渲染；值传递选项视图。
      const prefsState = useStoreSnapshot(runtime.prefs);
      const panelOpen = uiState.panelOpen === true;
      const sessionId = typeof uiState.currentSessionId === 'string' ? uiState.currentSessionId : null;
      const activeNoteId = typeof uiState.activeNoteId === 'string' ? uiState.activeNoteId : null;
      const activeNote = activeNoteId
        ? notesState.notes.find((note) => note.id === activeNoteId) || null
        : null;

      // 局部 UI 状态（HLD 5.2 第三层）：搜索词、筛选、选择集、导入预览、编辑草稿、删除确认。
      const [keywordInput, setKeywordInput] = React.useState('');
      const [keyword, setKeyword] = React.useState('');
      const [pinnedOnly, setPinnedOnly] = React.useState(false);
      const [selectedIds, setSelectedIds] = React.useState(() => new Set());
      const [importPreview, setImportPreview] = React.useState(null);
      const [draft, setDraft] = React.useState('');
      const [confirmDeleteId, setConfirmDeleteId] = React.useState(null);
      // 选项视图开合（FR-015）：局部视图状态，面板关闭时重置（下方 effect）。
      const [optionsOpen, setOptionsOpen] = React.useState(false);
      const rootRef = React.useRef(null);
      const cardRef = React.useRef(null);
      const fileInputRef = React.useRef(null);
      // 未保存草稿（防抖窗口内）：{noteId, content, sessionId}；AC-02／D-09。
      const unsavedRef = React.useRef(null);
      // 删除确认触发元素：确认/取消后的焦点归还来源；AC-01／D-08。
      const deleteTriggerRef = React.useRef(null);

      // 搜索防抖（FR-009）：timer 服务存在（cordis-client-runner 的 apply 中
      // new TimerService(ctx) 混入根 ctx，动态包需 inject: ['timer']），但其定时器
      // 随 fiber 释放、与组件级清理语义不契合，故采用 window.setTimeout＋effect 清理，
      // 符合运行时 React 指引（TIMER_REDIRECT：在事件处理或 React.useEffect 中创建
      // 定时器，并从 effect 清理返回回调式 disposer）。
      React.useEffect(() => {
        const timer = window.setTimeout(() => {
          setKeyword(keywordInput);
        }, SEARCH_DEBOUNCE_MS);
        return () => {
          window.clearTimeout(timer);
        };
      }, [keywordInput]);

      // 面板打开与会话切换时读取当前会话分区（HLD 5.3；幂等）。
      React.useEffect(() => {
        if (panelOpen && sessionId) store.load(sessionId);
      }, [panelOpen, sessionId]);

      // 打开时焦点入面板（NFR-002）。
      React.useEffect(() => {
        if (panelOpen && rootRef.current) rootRef.current.focus();
      }, [panelOpen]);

      // 关闭时重置筛选、选择集、导入预览与选项视图（组件保持挂载）。
      // 编辑草稿与 activeNoteId 跨开合保留（AC-02 裁决后的可辩护行为）。
      // 关闭时落盘未保存草稿并弃用清理空便签（UX-003、UX-004）。
      // editorFocusRequest 一并清除，避免新建标记残留到下次打开。
      React.useEffect(() => {
        if (panelOpen) return undefined;
        setKeywordInput('');
        setKeyword('');
        setPinnedOnly(false);
        setOptionsOpen(false);
        setSelectedIds((previous) => (previous.size === 0 ? previous : new Set()));
        setImportPreview(null);
        runtime.editorFocusRequest = false;
        const noteIdAtClose = activeNoteId;
        const flushPromise = flushUnsaved();
        if (noteIdAtClose) {
          flushPromise.then(() => {
            discardEmptyNote(noteIdAtClose);
          });
        }
      }, [panelOpen]);

      // 会话切换时清空选择集：选择集归属上一会话分区（C-12）。
      React.useEffect(() => {
        setSelectedIds((previous) => (previous.size === 0 ? previous : new Set()));
      }, [sessionId]);

      // 编辑草稿同步：随当前编辑对象切换先落盘未保存草稿再重置（UX-003，FR-004）。
      React.useEffect(() => {
        flushUnsaved();
        const note = activeNoteId
          ? notesState.notes.find((item) => item.id === activeNoteId) || null
          : null;
        setDraft(note ? String(note.content || '') : '');
      }, [activeNoteId]);

      // 编辑防抖自动持久化（AC-02／D-09）：内容变化后 AUTO_SAVE_DEBOUNCE_MS 落盘。
      // 内容未变时不挂起（store updateNote 亦跳过，双重保障）。
      React.useEffect(() => {
        if (!activeNote || !sessionId) return undefined;
        if (draft === String(activeNote.content || '')) {
          unsavedRef.current = null;
          return undefined;
        }
        unsavedRef.current = { noteId: activeNote.id, content: draft, sessionId };
        const timer = window.setTimeout(() => {
          flushUnsaved();
        }, AUTO_SAVE_DEBOUNCE_MS);
        return () => {
          window.clearTimeout(timer);
        };
      }, [draft, activeNoteId, sessionId]);

      // 容量守卫提示：分区估算超过阈值时建议导出备份（HLD 5.4）。
      React.useEffect(() => {
        if (panelOpen && notesState.capacityWarning) toast.report('info', 'panel.storageCapacity');
      }, [panelOpen, notesState.capacityWarning]);

      /** 重置全部筛选（FR-010）。 */
      function resetFilters() {
        setKeywordInput('');
        setKeyword('');
        setPinnedOnly(false);
      }

      /** 新建便签（FR-003）：立即持久化空便签并打开编辑区。 */
      async function handleNew() {
        if (!sessionId) return;
        const result = await store.createNote(sessionId, '');
        if (result.ok) {
          runtime.editorFocusRequest = true;
          ui.setActiveNoteId(result.note.id);
        } else {
          toast.report('error', storageToastKey(result.reason));
        }
      }

      /**
       * 立即落盘未保存草稿（防抖窗口外的显式触发：切换、收起、关闭、保存钮）。
       * @returns {Promise<void>} 落盘结果；无挂起时立即 resolve。
       */
      function flushUnsaved() {
        const pending = unsavedRef.current;
        unsavedRef.current = null;
        if (!pending) return Promise.resolve();
        return store.updateNote(pending.sessionId, pending.noteId, { content: pending.content });
      }

      /**
       * 弃用清理空便签（UX-004）：收起编辑区/关闭面板时将无内容便签从
       * store 与存储移除，列表不再残留「（无内容）」。
       * @param {string} noteId - 便签 id。
       */
      async function discardEmptyNote(noteId) {
        const note = store.getSnapshot().notes.find((item) => item.id === noteId);
        if (!note) return;
        if (String(note.content || '').trim().length > 0) return;
        await store.deleteNote(note.sessionId, noteId);
        if (ui.getSnapshot().activeNoteId === noteId) ui.setActiveNoteId(null);
        setSelectedIds((previous) => {
          if (!previous.has(noteId)) return previous;
          const next = new Set(previous);
          next.delete(noteId);
          return next;
        });
      }

      /** 保存编辑中的便签（FR-004；自动保存路径的手动触发，AC-02）。 */
      async function handleSave() {
        if (!activeNote || !sessionId) return;
        unsavedRef.current = null; // 手动保存即落盘，清除防抖挂起
        const result = await store.updateNote(sessionId, activeNote.id, { content: draft });
        if (result.ok) toast.report('info', 'panel.saved');
        else toast.report('error', storageToastKey(result.reason));
      }

      /** 编辑区发送：所见即所得——落盘当前草稿后以草稿内容发送（UX-001、AC-02）。 */
      function handleEditorSend() {
        if (!activeNote) return;
        flushUnsaved(); // 落盘当前草稿（fire-and-forget）
        sendNoteToConversation({ id: activeNote.id, content: draft });
      }

      /** 收起编辑区：落盘草稿，随后弃用清理空便签（UX-003、UX-004）。 */
      function handleCloseEditor() {
        const noteId = activeNoteId;
        flushUnsaved().then(() => {
          if (noteId) discardEmptyNote(noteId);
        });
        ui.setActiveNoteId(null);
      }

      /** 请求删除：弹轻确认对话框（AC-01／D-08）；记录触发元素供焦点归还。 */
      function requestDelete(noteId, triggerElement) {
        deleteTriggerRef.current = triggerElement || null;
        setConfirmDeleteId(noteId);
      }

      /** 焦点归还至删除触发元素（确认/取消后；AC-01 焦点管理）。 */
      function restoreDeleteFocus() {
        const element = deleteTriggerRef.current;
        deleteTriggerRef.current = null;
        if (element && typeof element.focus === 'function') {
          try {
            element.focus();
          } catch (_error) {
            // 元素可能已随列表刷新移除；归还失败不阻断。
          }
        }
      }

      /** 取消删除确认：关闭对话框并归还焦点（AC-01）。 */
      function handleCancelDelete() {
        setConfirmDeleteId(null);
        restoreDeleteFocus();
      }

      /** 确认删除：关闭对话框、归还焦点后执行删除（AC-01）。 */
      function handleConfirmDelete() {
        const noteId = confirmDeleteId;
        setConfirmDeleteId(null);
        restoreDeleteFocus();
        if (noteId) handleDelete(noteId);
      }

      /** 删除便签（FR-005；轻确认后执行，AC-01／D-08）。 */
      async function handleDelete(noteId) {
        if (!sessionId) return;
        const result = await store.deleteNote(sessionId, noteId);
        if (result.ok) {
          if (activeNoteId === noteId) ui.setActiveNoteId(null);
          setSelectedIds((previous) => {
            const next = new Set(previous);
            next.delete(noteId);
            return next;
          });
          toast.report('info', 'panel.deleted');
        } else {
          toast.report('error', storageToastKey(result.reason));
        }
      }

      /** 切换置顶（FR-007）。 */
      async function handleTogglePin(noteId) {
        if (!sessionId) return;
        const result = await store.togglePin(sessionId, noteId);
        if (!result.ok && result.reason !== 'not-found') toast.report('error', storageToastKey(result.reason));
      }

      /** 切换行选择（导出所选范围用；FR-012）。 */
      function handleToggleSelect(noteId) {
        setSelectedIds((previous) => {
          const next = new Set(previous);
          if (next.has(noteId)) next.delete(noteId);
          else next.add(noteId);
          return next;
        });
      }

      /** 导出当前会话便签：全量或所选（FR-012）。 */
      function handleExport() {
        const allNotes = notesState.notes;
        const selected = allNotes.filter((note) => selectedIds.has(note.id));
        const exportNotes = selected.length > 0 ? selected : allNotes;
        if (exportNotes.length === 0) {
          toast.report('error', 'panel.exportEmpty');
          return;
        }
        try {
          const text = serializeExport({ sessionId, notes: exportNotes });
          const blob = new Blob([text], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a'); // 事件处理内创建，组件外不写 DOM（R-09）
          anchor.href = url;
          anchor.download = exportFileName(sessionId);
          anchor.click();
          window.setTimeout(() => {
            URL.revokeObjectURL(url);
          }, 1000);
          toast.report('info', 'panel.exportOk', { count: exportNotes.length });
        } catch (_error) {
          // 导出失败专用文案（Blob/URL/下载路径异常），不误报存储写入失败。
          toast.report('error', 'panel.exportFailed');
        }
      }

      /** 选择导入文件并解析预览（FR-013）。 */
      function handleImportFileChange(event) {
        const input = event.currentTarget;
        const file = input.files && input.files.length > 0 ? input.files[0] : null;
        input.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const parsed = parseImport(typeof reader.result === 'string' ? reader.result : '');
          if (!parsed.ok) {
            toast.report('error', IMPORT_TOAST_KEYS[parsed.reason] || 'panel.importBadJson');
            return;
          }
          const plan = planImport(store.getSnapshot().notes, parsed.notes);
          setImportPreview({ notes: parsed.notes, plan });
        };
        reader.onerror = () => {
          // 文件读取失败专用文案，与「内容非法 JSON」（onload 路径）区分。
          toast.report('error', 'panel.importReadFailed');
        };
        reader.readAsText(file);
      }

      /** 按所选策略执行导入（FR-013）。 */
      async function handleApplyImport(strategy) {
        if (!importPreview || !sessionId) return;
        const result = await store.importNotes(sessionId, importPreview.notes, strategy);
        if (result.ok) {
          toast.report('info', 'panel.importOk', { applied: result.applied, skipped: result.skipped });
          setSelectedIds(new Set());
        } else {
          toast.report('error', storageToastKey(result.reason));
        }
        setImportPreview(null);
      }

      /** 面板键盘：Escape 关闭（选项视图开启先返回列表；有导入预览先取消预览）；Tab 陷阱。 */
      function handleRootKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          if (optionsOpen) {
            // 选项视图开启态：先返回列表视图（FR-015 保守默认，HLD 4.2）。
            setOptionsOpen(false);
            return;
          }
          if (importPreview) {
            setImportPreview(null);
            return;
          }
          closePanel();
          return;
        }
        if (event.key === 'Tab') {
          trapTab(event, cardRef.current || rootRef.current);
        }
      }

      /** 面板打开态的点击关闭（遮罩；Q-08／TBD-10 未裁决，暂定关闭）。 */
      function handleMaskClose() {
        closePanel();
      }

      /** 设置写入（FR-015～FR-017）：经 prefsStore 写穿；失败报存储类提示（HLD 4.3）。 */
      function handleSetPrefs(patch) {
        runtime.prefs.set(patch).then((result) => {
          if (!result.ok) toast.report('error', storageToastKey(result.reason));
        });
      }

      /** 恢复默认（Q-12／D-21：恢复默认入口）。 */
      function handleRestoreDefaults() {
        runtime.prefs.reset().then((result) => {
          if (!result.ok) toast.report('error', storageToastKey(result.reason));
        });
      }

      if (!panelOpen) return null; // 关闭态渲染空节点（C-16）

      const allNotes = notesState.notes;
      const visible = filterSortNotes(allNotes, { keyword, pinnedOnly });
      const filtersActive = keyword.length > 0 || pinnedOnly;
      const exportLabel = selectedIds.size > 0
        ? t('panel.exportSelected', { count: selectedIds.size })
        : t('panel.exportAll', { count: allNotes.length });

      function renderBody() {
        if (!sessionId) {
          return h(EmptyState, { title: t('panel.noSessionTitle'), body: t('panel.noSessionBody') });
        }
        // 会话存在但加载尚未开始（idle）归入 loading 分支，避免闪空态。
        if (notesState.status === 'idle' || notesState.status === 'loading') {
          return h('div', { className: 'dn-state' }, t('panel.loading'));
        }
        if (notesState.status === 'error') {
          return h('div', { className: 'dn-state dn-state-error' },
            h('span', null, t('panel.errorTitle')),
            h(Button, { label: t('panel.retry'), onClick: () => store.load(sessionId) }));
        }
        if (allNotes.length === 0) {
          return h(EmptyState, {
            title: t('panel.emptyTitle'),
            body: t('panel.emptyBody'),
            action: h(Button, { variant: 'primary', label: t('panel.new'), onClick: handleNew }),
          });
        }
        if (visible.length === 0) {
          return h(EmptyState, {
            title: t('panel.emptySearchTitle'),
            body: t('panel.emptySearchBody'),
            action: h(Button, { label: t('panel.filterReset'), onClick: resetFilters }),
          });
        }
        return h('div', { className: 'dn-note-list', role: 'list' },
          visible.map((note) => h(ListRow, {
            key: note.id,
            note,
            t,
            selected: selectedIds.has(note.id),
            onSelect: handleToggleSelect,
            onOpen: (noteId) => ui.setActiveNoteId(noteId),
            onTogglePin: handleTogglePin,
            onDelete: requestDelete,
            onSend: sendNoteToConversation,
          })));
      }

      /** 列表视图卡体（操作区／搜索／筛选／导入预览／列表／编辑区；FR-002～FR-014）。 */
      function renderCardBody() {
        return [
          // 操作区：新建、导入、导出（FR-003、FR-012、FR-013）
          h('div', { className: 'dn-panel-toolbar', key: 'card-toolbar' },
            h(Button, { variant: 'primary', label: t('panel.new'), onClick: handleNew, disabled: !sessionId }),
            h(Button, {
              label: t('panel.import'),
              onClick: () => {
                if (fileInputRef.current) fileInputRef.current.click();
              },
              disabled: !sessionId,
            }),
            h(Button, { label: exportLabel, onClick: handleExport, disabled: allNotes.length === 0 }),
            h('input', {
              ref: fileInputRef,
              type: 'file',
              accept: 'application/json,.json',
              style: { display: 'none' },
              'aria-label': t('panel.import'),
              onChange: handleImportFileChange,
            })),
          // 搜索区（FR-009）
          h('div', { className: 'dn-panel-search', key: 'card-search' },
            h(TextInput, {
              value: keywordInput,
              onChange: (event) => setKeywordInput(event.currentTarget.value),
              placeholder: t('panel.searchPlaceholder'),
              label: t('panel.searchPlaceholder'),
            })),
          // 筛选区（FR-010；标签筛选随 v0.1.3／AC-04 移除）
          h('div', { className: 'dn-panel-filters', key: 'card-filters' },
            h(Switch, {
              checked: pinnedOnly,
              label: t('panel.filterPinned'),
              onChange: () => setPinnedOnly(!pinnedOnly),
            }),
            filtersActive ? h(Button, { label: t('panel.filterReset'), onClick: resetFilters }) : null),
          // 导入预览区（FR-013）：数量、冲突明细（UX-006）与策略动作。
          importPreview != null
            ? h('div', { className: 'dn-import-preview', role: 'group', 'aria-label': t('panel.import'), key: 'card-import-preview' },
              h('span', null, t('panel.importPreview', {
                count: importPreview.plan.total,
                conflicts: importPreview.plan.conflictCount,
              })),
              importPreview.plan.conflictCount > 0
                ? h('ul', { className: 'dn-import-conflicts', 'aria-label': t('panel.importConflictList') },
                  importPreview.plan.conflictIds.map((id) => {
                    const incoming = importPreview.notes.find((note) => note.id === id);
                    return h('li', { key: id }, incoming ? summarizeNote(incoming, t) : id);
                  }))
                : null,
              h('div', { className: 'dn-import-preview-actions' },
                h(Button, { variant: 'primary', label: t('panel.importOverwrite'), onClick: () => handleApplyImport('overwrite') }),
                h(Button, { label: t('panel.importSkip'), onClick: () => handleApplyImport('skip') }),
                h(Button, { label: t('panel.importCancel'), onClick: () => setImportPreview(null) })))
            : null,
          // 列表区（FR-006）
          h('div', { className: 'dn-panel-body', key: 'card-body' }, renderBody()),
          // 编辑区（FR-004、FR-007、FR-014；自动保存 AC-02、删除确认 AC-01）
          activeNote != null
            ? h(NoteEditor, {
              key: activeNote.id,
              note: activeNote,
              draft,
              hasUnsaved: draft !== String(activeNote.content || ''),
              t,
              onDraftChange: (event) => setDraft(event.currentTarget.value),
              onTogglePin: () => handleTogglePin(activeNote.id),
              onSave: handleSave,
              onDelete: (event) => requestDelete(activeNote.id, event && event.currentTarget),
              onSend: handleEditorSend,
              onClose: handleCloseEditor,
            })
            : null,
        ];
      }

      return h(Panel, {
        open: panelOpen,
        onClose: handleMaskClose,
        title: t('panel.title'),
        closeLabel: t('panel.close'),
        // 选项区入口（FR-015）：设置图标按钮，切换选项视图（HLD 4.2）。
        headerActions: h(IconButton, {
          label: t('options.settings'),
          pressed: optionsOpen,
          onClick: () => setOptionsOpen(!optionsOpen),
        }, h(SettingsGlyphIcon, { size: 14 })),
        rootRef,
        cardRef,
        onKeyDown: handleRootKeyDown,
        // 删除轻确认对话框（AC-01／D-08）：根级叠加层，独立于卡片。
        overlay: confirmDeleteId != null
          ? h(ConfirmDialog, {
            title: t('panel.confirmDeleteTitle'),
            body: t('panel.confirmDeleteBody'),
            confirmLabel: t('panel.confirmDeleteConfirm'),
            cancelLabel: t('panel.confirmDeleteCancel'),
            onConfirm: handleConfirmDelete,
            onCancel: handleCancelDelete,
          })
          : null,
        children: h('div', { className: 'dn-panel-card-body', style: { display: 'flex', flexDirection: 'column', minHeight: 0 } },
          // 选项视图（FR-015～FR-017）：开启时替换列表视图面；提示条两模式均可见。
          optionsOpen
            ? h(OptionsView, {
              t,
              prefs: prefsState,
              onSet: handleSetPrefs,
              onRestore: handleRestoreDefaults,
            })
            : renderCardBody(),
          // 面板内提示条
          h(FeedbackToast, { toast, t, variant: 'panel' })),
      });
    }

    /* ========================================================================
     * 分段 9：注册层（HLD 4.5；T-004）
     * ==================================================================== */

    /**
     * 插件注册：locale 字典注册、运行时实例构建、三槽位注入与注册
     * （conversation.input.right／conversation.composer.dock／shell.overlay；AC-03）。
     * 全部资源在所属效果中登记并随上下文清理（注册即效果，HLD 1.3 第 2 条）。
     * @param {object} ctx - 客户端 cordis 上下文。
     */
    function apply(ctx) {
      // 语言包注册：内联 zh/en 字典经客户端 locale 服务注册；
      // 内容与 locale/zh.json、locale/en.json 的 UI 键一致。
      ctx.effect(
        () => ctx.locale.register(LOCALE_NS, { en: DICT_EN, zh: DICT_ZH }),
        'dsh-note: locale dictionaries',
      );
      runtime.locale = ctx.locale;
      // bind 返回按命名空间稳定的翻译函数（调用时读取活动语言）。
      runtime.t = ctx.locale.bind(LOCALE_NS);

      // 运行时实例（基础设施层与领域模块层）。
      runtime.adapter = createStorageAdapter();
      runtime.store = createNotesStore({ adapter: runtime.adapter });
      runtime.prefs = createPrefsStore({ adapter: runtime.adapter });
      runtime.ui = createUiStore();
      runtime.bridge = createSendBridge();
      runtime.toast = createToastSource();
      // 设置加载（异步；加载期间用默认值——不阻断挂载，HLD 5.4）。
      runtime.prefs.load();

      // 工具行入口（FR-001 修订，v0.1.3／AC-03）；order 暂定，安装后实机核验。
      ctx.slots.inject(SLOT_INPUT_RIGHT, () => ctx.slots.register({
        name: SLOT_INPUT_RIGHT,
        id: ID_ENTRY,
        order: ORDER_ENTRY,
        label: () => (typeof runtime.t === 'function' ? runtime.t('entry.label') : 'entry.label'),
        locale: LOCALE_NS,
      }, NoteEntryButton));

      // 置顶快捷条（FR-008）。
      ctx.slots.inject(SLOT_DOCK, () => ctx.slots.register({
        name: SLOT_DOCK,
        id: ID_STRIP,
        order: ORDER_STRIP,
        label: () => (typeof runtime.t === 'function' ? runtime.t('strip.label') : 'strip.label'),
        locale: LOCALE_NS,
      }, PinnedStrip));

      // 浮层管理面板（FR-002）；shell.overlay 为 root 域、click-through，
      // 面板根节点自行声明指针事件（C-16）。
      ctx.slots.inject(SLOT_OVERLAY, () => ctx.slots.register({
        name: SLOT_OVERLAY,
        id: ID_PANEL,
        order: ORDER_PANEL,
        label: () => (typeof runtime.t === 'function' ? runtime.t('panel.title') : 'panel.title'),
        locale: LOCALE_NS,
      }, NotePanel));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      /**
       * 测试接缝：暴露纯逻辑工厂与常量，供单元/集成测试注入；
       * 模块表忽略多余键，本对象无副作用（任务书测试接缝要求）。
       */
      __dshNote: {
        META_KEY,
        SESSION_KEY_PREFIX,
        SCHEMA_VERSION,
        CAPACITY_LIMIT_BYTES,
        SEARCH_DEBOUNCE_MS,
        AUTO_SAVE_DEBOUNCE_MS,
        PINNED_STRIP_LIMIT,
        TOAST_DISMISS_MS,
        PREFS_KEY,
        DEFAULT_PREFS,
        ICON_SIZE_MIN,
        ICON_SIZE_MAX,
        LANGUAGE_OPTIONS,
        LOCALE_NS,
        SLOT_DOCK,
        SLOT_INPUT_RIGHT,
        SLOT_OVERLAY,
        ID_ENTRY,
        ID_STRIP,
        ID_PANEL,
        ORDER_ENTRY,
        ORDER_STRIP,
        ORDER_PANEL,
        DICTIONARIES: { en: DICT_EN, zh: DICT_ZH },
        createStorageAdapter,
        createNotesStore,
        createUiStore,
        createSendBridge,
        createToastSource,
        createPrefsStore,
        normalizePrefs,
        overrideLanguage,
        interpolateTemplate,
        filterSortNotes,
        pinnedNotesOf,
        serializeExport,
        parseImport,
        planImport,
        applyImport,
        normalizeNote,
        makeNoteId,
        estimateBytes,
        collectFocusables,
        trapTab,
        formatTimestamp,
        exportFileName,
        /** 运行时容器（apply 填充）：集成测试可经其驱动 ui/store/bridge/toast。 */
        runtime,
      },
    };
  },
});
