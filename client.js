// dsh-note 客户端半：构建产物（T-038／D-31：esbuild 打包 src/；勿手改——改 src/ 后 npm run build）。
// 内部分段对应 src/ 模块（HLD 4.1）：constants／storageAdapter／notesStore／importExport／
// sendBridge／uiStore／runtime＋coordination／components／businessComponents／index（注册层）。
// 红线：仅 require('react')（R-07）；颜色仅 --dsw-alias-* 令牌（R-08）；
// 组件外不写 DOM、不向宿主页面追加第二个应用（R-09）；不写会话事件（R-10）。
window.__ModuleLoader__.load({
  id: '@local/dsh-note',
  factory(require) {
var __dshNoteBundle = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    __dshNote: () => __dshNote,
    apply: () => apply,
    inject: () => inject
  });

  // src/constants.js
  var META_KEY = "dsh-note:meta";
  var NOTES_KEY = "dsh-note:notes";
  var SESSION_KEY_PREFIX = "dsh-note:s:";
  var SCHEMA_VERSION = 3;
  var IMPORTABLE_LEGACY_VERSIONS = [1, 2];
  var CAPACITY_LIMIT_BYTES = 4 * 1024 * 1024;
  var SEARCH_DEBOUNCE_MS = 300;
  var AUTO_SAVE_DEBOUNCE_MS = 500;
  var PINNED_STRIP_LIMIT = 6;
  var PREFS_KEY = "dsh-note:prefs";
  var DEFAULT_PREFS = Object.freeze({ language: "auto", iconSize: 20, panelWidth: 380, panelHeight: 640 });
  var ICON_SIZE_MIN = 12;
  var ICON_SIZE_MAX = 256;
  var PANEL_WIDTH_MIN = 320;
  var PANEL_WIDTH_MAX = 1280;
  var PANEL_HEIGHT_MIN = 320;
  var PANEL_HEIGHT_MAX = 1280;
  var LANGUAGE_OPTIONS = Object.freeze(["auto", "zh", "en"]);
  var LOCALE_NS = "dshNote";
  var SLOT_DOCK = "conversation.composer.dock";
  var SLOT_INPUT_RIGHT = "conversation.input.right";
  var SLOT_OVERLAY = "shell.overlay";
  var ID_ENTRY = "note-entry";
  var ID_STRIP = "note-pinned-strip";
  var ID_PANEL = "note-panel";
  var ORDER_ENTRY = 2;
  var ORDER_STRIP = 3;
  var ORDER_PANEL = 20;

  // locale/en.json
  var en_default = {
    meta: {
      title: "Notes",
      description: "Keep plain-text notes inside a session: create, edit, delete, pin, search, filter, import and export JSON, and send notes to the conversation.",
      detail: "docs/DETAIL.md"
    },
    "entry.label": "Notes",
    "entry.tooltip": "Open the notes panel",
    "strip.label": "Pinned notes",
    "note.untitled": "(empty note)",
    "panel.title": "Notes",
    "panel.close": "Close",
    "panel.closeEditor": "Close editor",
    "panel.new": "New note",
    "panel.searchPlaceholder": "Search note content",
    "panel.filterPinned": "Pinned only",
    "panel.filterReset": "Reset filters",
    "panel.loading": "Loading…",
    "panel.errorTitle": "Failed to load notes",
    "panel.retry": "Retry",
    "panel.emptyTitle": "No notes yet",
    "panel.emptyBody": "Select New note to write your first note.",
    "panel.emptySearchTitle": "No matching notes",
    "panel.emptySearchBody": "Adjust the keyword or reset filters.",
    "panel.rowSelect": "Select note",
    "panel.rowPin": "Pin",
    "panel.rowUnpin": "Unpin",
    "panel.rowDelete": "Delete note",
    "panel.rowSend": "Send to conversation",
    "panel.editorPlaceholder": "Write a note…",
    "panel.editorLabel": "Note content",
    "panel.save": "Save",
    "panel.saved": "Saved",
    "panel.saveUnsaved": "Save (unsaved)",
    "panel.delete": "Delete",
    "panel.deleted": "Note deleted",
    "panel.confirmDeleteTitle": "Delete note",
    "panel.confirmDeleteBody": "This cannot be undone. Delete this note?",
    "panel.confirmDeleteConfirm": "Delete",
    "panel.confirmDeleteCancel": "Cancel",
    "panel.pin": "Pinned",
    "panel.import": "Import",
    "panel.export": "Export",
    "panel.exportAll": "Export all ({count})",
    "panel.exportSelected": "Export selected ({count})",
    "panel.exportEmpty": "There is nothing to export",
    "panel.exportOk": "Exported {count} notes",
    "panel.exportFailed": "Export failed",
    "panel.importPreview": "Import preview: {count} notes, {conflicts} conflict with existing notes (same id, different version)",
    "panel.importConflictList": "Conflicting notes",
    "panel.importOverwrite": "Overwrite",
    "panel.importSkip": "Skip conflicts",
    "panel.importCancel": "Cancel",
    "panel.importOk": "Import done: {applied} applied, {skipped} skipped",
    "panel.importBadJson": "Import failed: the file is not valid JSON",
    "panel.importBadNotes": "Import failed: the file has no notes array",
    "panel.importBadVersion": "Import failed: unsupported data version",
    "panel.importEmptyFile": "Import failed: the file contains no notes",
    "panel.importReadFailed": "Import failed: the file could not be read",
    "panel.sendOk": "Inserted into the conversation input",
    "panel.sendNoInput": "The conversation input is unavailable",
    "panel.sendEmpty": "The note is empty",
    "panel.sendRejected": "The input area refused the insertion; please retry",
    "panel.storageReadFailed": "Failed to read the stored notes",
    "panel.storageWriteFailed": "Save failed: browser storage is unavailable or the quota is exceeded",
    "panel.storageCorrupt": "The stored data is malformed",
    "panel.storageCapacity": "Notes are nearing the storage limit; consider exporting a backup",
    "panel.toastDismiss": "Dismiss",
    "options.settings": "Options",
    "options.title": "Options",
    "options.language": "Language",
    "options.languageAuto": "Follow system",
    "options.languageZh": "中文",
    "options.languageEn": "English",
    "options.iconSize": "Icon size",
    "options.iconSizeHint": "{min}–{max} px",
    "options.iconSizeInvalid": "Invalid value; reverted to the default ({size})",
    "options.panelWidth": "Panel width",
    "options.panelHeight": "Panel height",
    "options.panelSizeHint": "{min}–{max} px",
    "options.panelSizeInvalid": "Invalid value; reverted to the default ({size})",
    "options.restoreDefaults": "Restore defaults"
  };

  // locale/zh.json
  var zh_default = {
    meta: {
      title: "便签",
      description: "在会话内记录纯文本便签：增删改查、置顶、搜索筛选、JSON 导入导出，并可发送到对话。",
      detail: "docs/DETAIL.md"
    },
    "entry.label": "便签",
    "entry.tooltip": "打开便签管理面板",
    "strip.label": "置顶便签",
    "note.untitled": "（无内容）",
    "panel.title": "便签管理",
    "panel.close": "关闭",
    "panel.closeEditor": "收起编辑区",
    "panel.new": "新建便签",
    "panel.searchPlaceholder": "搜索便签内容",
    "panel.filterPinned": "仅看置顶",
    "panel.filterReset": "重置筛选",
    "panel.loading": "加载中…",
    "panel.errorTitle": "读取便签失败",
    "panel.retry": "重试",
    "panel.emptyTitle": "还没有便签",
    "panel.emptyBody": "点击「新建便签」记录第一条想法。",
    "panel.emptySearchTitle": "没有匹配的便签",
    "panel.emptySearchBody": "调整关键词，或重置筛选。",
    "panel.rowSelect": "选择便签",
    "panel.rowPin": "置顶",
    "panel.rowUnpin": "取消置顶",
    "panel.rowDelete": "删除便签",
    "panel.rowSend": "发送到对话",
    "panel.editorPlaceholder": "记录想法…",
    "panel.editorLabel": "便签内容",
    "panel.save": "保存",
    "panel.saved": "已保存",
    "panel.saveUnsaved": "保存（未保存）",
    "panel.delete": "删除",
    "panel.deleted": "便签已删除",
    "panel.confirmDeleteTitle": "删除便签",
    "panel.confirmDeleteBody": "删除后不可恢复。确定删除这条便签吗？",
    "panel.confirmDeleteConfirm": "删除",
    "panel.confirmDeleteCancel": "取消",
    "panel.pin": "置顶",
    "panel.import": "导入",
    "panel.export": "导出",
    "panel.exportAll": "导出全部（{count} 条）",
    "panel.exportSelected": "导出所选（{count} 条）",
    "panel.exportEmpty": "没有可导出的便签",
    "panel.exportOk": "已导出 {count} 条便签",
    "panel.exportFailed": "导出失败",
    "panel.importPreview": "导入预览：共 {count} 条，其中 {conflicts} 条与现有便签冲突（同 id 且版本不同）",
    "panel.importConflictList": "冲突便签",
    "panel.importOverwrite": "覆盖导入",
    "panel.importSkip": "跳过冲突",
    "panel.importCancel": "取消",
    "panel.importOk": "导入完成：应用 {applied} 条，跳过 {skipped} 条",
    "panel.importBadJson": "导入失败：文件不是合法 JSON",
    "panel.importBadNotes": "导入失败：文件缺少 notes 数组",
    "panel.importBadVersion": "导入失败：数据版本不支持",
    "panel.importEmptyFile": "导入失败：文件中没有便签",
    "panel.importReadFailed": "导入失败：文件读取失败",
    "panel.sendOk": "已插入对话输入区",
    "panel.sendNoInput": "对话输入区暂不可用",
    "panel.sendEmpty": "便签内容为空",
    "panel.sendRejected": "输入区拒绝插入，请重试",
    "panel.storageReadFailed": "读取便签数据失败",
    "panel.storageWriteFailed": "保存失败：浏览器存储不可用或配额不足",
    "panel.storageCorrupt": "存储数据格式异常",
    "panel.storageCapacity": "便签数据已接近存储上限，建议导出备份",
    "panel.toastDismiss": "关闭提示",
    "options.settings": "选项",
    "options.title": "选项",
    "options.language": "语言",
    "options.languageAuto": "跟随系统",
    "options.languageZh": "中文",
    "options.languageEn": "English",
    "options.iconSize": "图标大小",
    "options.iconSizeHint": "{min}–{max} 像素",
    "options.iconSizeInvalid": "数值无效，已恢复默认（{size}）",
    "options.panelWidth": "面板宽度",
    "options.panelHeight": "面板高度",
    "options.panelSizeHint": "{min}–{max} 像素",
    "options.panelSizeInvalid": "数值无效，已恢复默认（{size}）",
    "options.restoreDefaults": "恢复默认"
  };

  // src/locale.js
  var { meta: _metaEn, ...enUi } = en_default;
  var { meta: _metaZh, ...zhUi } = zh_default;
  var DICT_EN = enUi;
  var DICT_ZH = zhUi;

  // src/config.js
  var INFO_TOAST_MS = 2e3;
  var ERROR_TOAST_MS = 4e3;
  function toastDurationMs(level) {
    return level === "error" ? ERROR_TOAST_MS : INFO_TOAST_MS;
  }

  // src/storageAdapter.js
  function estimateBytes(value) {
    let json;
    try {
      json = JSON.stringify(value);
    } catch (_error) {
      return 0;
    }
    return typeof json === "string" ? json.length * 2 : 0;
  }
  function makeStorageError(reason, cause) {
    const error = new Error(reason);
    error.reason = reason;
    if (cause !== void 0) error.cause = cause;
    return error;
  }
  function reasonOf(error) {
    return error && typeof error.reason === "string" ? error.reason : "unknown";
  }
  function makeNoteId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }
  function normalizeNote(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = typeof raw.id === "string" && raw.id.length > 0 ? raw.id : null;
    if (id === null) return null;
    const content = typeof raw.content === "string" ? raw.content : "";
    const pinned = raw.pinned === true;
    const createdAt = typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now();
    const updatedAt = typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt;
    return { id, content, pinned, createdAt, updatedAt };
  }
  function createStorageAdapter(options) {
    const storage = options && options.storage || (typeof globalThis !== "undefined" ? globalThis.localStorage : void 0);
    function requireStorage() {
      if (!storage) throw makeStorageError("unavailable");
      return storage;
    }
    function readRaw(key) {
      try {
        return requireStorage().getItem(key);
      } catch (error) {
        if (error && error.reason === "unavailable") throw error;
        throw makeStorageError("read-failed", error);
      }
    }
    function writeRaw(key, value) {
      try {
        requireStorage().setItem(key, value);
      } catch (error) {
        if (error && error.reason === "unavailable") throw error;
        throw makeStorageError("write-failed", error);
      }
    }
    function removeRaw(key) {
      try {
        requireStorage().removeItem(key);
      } catch (error) {
        if (error && error.reason === "unavailable") throw error;
        throw makeStorageError("write-failed", error);
      }
    }
    function enumerateKeys() {
      const store = storage;
      const keys = [];
      if (!store) return keys;
      if (typeof store.key === "function" && typeof store.length === "number") {
        for (let i = 0; i < store.length; i += 1) {
          const key = store.key(i);
          if (typeof key === "string") keys.push(key);
        }
        return keys;
      }
      if (store.raw && typeof store.raw.keys === "function") {
        for (const key of store.raw.keys()) keys.push(key);
      }
      return keys;
    }
    function migratePartitionsToGlobal() {
      const merged = /* @__PURE__ */ new Map();
      const addNotes = (items) => {
        if (!Array.isArray(items)) return;
        for (const item of items) {
          const normalized = normalizeNote(item);
          if (normalized === null) continue;
          const existing = merged.get(normalized.id);
          if (existing === void 0 || (normalized.updatedAt || 0) > (existing.updatedAt || 0)) {
            merged.set(normalized.id, normalized);
          }
        }
      };
      const globalRaw = readRaw(NOTES_KEY);
      if (globalRaw !== null && globalRaw !== void 0) {
        try {
          const parsedGlobal = JSON.parse(globalRaw);
          if (parsedGlobal && Array.isArray(parsedGlobal.notes)) addNotes(parsedGlobal.notes);
        } catch (_error) {
        }
      }
      const sessionKeys = enumerateKeys().filter((key) => key.indexOf(SESSION_KEY_PREFIX) === 0);
      for (const key of sessionKeys) {
        const raw = readRaw(key);
        if (raw !== null && raw !== void 0) {
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch (_error) {
            parsed = null;
          }
          if (parsed && Array.isArray(parsed.notes)) addNotes(parsed.notes);
        }
        try {
          removeRaw(key);
        } catch (_error) {
        }
      }
      if (merged.size > 0) {
        writeRaw(NOTES_KEY, JSON.stringify({ notes: Array.from(merged.values()) }));
      }
    }
    async function readMeta() {
      const raw = readRaw(META_KEY);
      let storedVersion = null;
      if (raw !== null && raw !== void 0) {
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch (error) {
          throw makeStorageError("corrupt", error);
        }
        storedVersion = parsed && typeof parsed.schemaVersion === "number" ? parsed.schemaVersion : null;
      }
      if (storedVersion === null || storedVersion < SCHEMA_VERSION) {
        migratePartitionsToGlobal();
      }
      const meta = storedVersion === SCHEMA_VERSION ? { schemaVersion: SCHEMA_VERSION } : { schemaVersion: SCHEMA_VERSION, sourceVersion: storedVersion === null ? void 0 : storedVersion };
      if (storedVersion !== SCHEMA_VERSION) {
        try {
          writeRaw(META_KEY, JSON.stringify(meta));
        } catch (_error) {
        }
      }
      return meta;
    }
    async function readPrefs() {
      const raw = readRaw(PREFS_KEY);
      if (raw === null || raw === void 0) return null;
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw makeStorageError("corrupt", error);
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw makeStorageError("corrupt");
      }
      return parsed;
    }
    async function writePrefs(prefs) {
      writeRaw(PREFS_KEY, JSON.stringify(prefs));
    }
    async function listNotes() {
      const raw = readRaw(NOTES_KEY);
      if (raw === null || raw === void 0) return [];
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw makeStorageError("corrupt", error);
      }
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.notes)) {
        throw makeStorageError("corrupt");
      }
      const notes = [];
      for (const item of parsed.notes) {
        const normalized = normalizeNote(item);
        if (normalized) notes.push(normalized);
      }
      return notes;
    }
    async function writeNotes(notes) {
      writeRaw(NOTES_KEY, JSON.stringify({ notes }));
    }
    async function putNote(note) {
      const normalized = normalizeNote(note);
      if (normalized === null) throw makeStorageError("corrupt");
      const notes = await listNotes();
      const index = notes.findIndex((item) => item.id === normalized.id);
      if (index >= 0) notes[index] = normalized;
      else notes.push(normalized);
      await writeNotes(notes);
    }
    async function deleteNote(noteId) {
      const notes = (await listNotes()).filter((item) => item.id !== noteId);
      await writeNotes(notes);
    }
    async function replaceNotes(notes) {
      const normalized = [];
      for (const item of notes) {
        const entry = normalizeNote(item);
        if (entry) normalized.push(entry);
      }
      await writeNotes(normalized);
    }
    async function clearNotes() {
      removeRaw(NOTES_KEY);
    }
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
      writePrefs
    };
  }

  // src/importExport.js
  function serializeExport(options) {
    const spec = options && typeof options === "object" ? options : {};
    return JSON.stringify(
      {
        schemaVersion: SCHEMA_VERSION,
        exportedAt: Date.now(),
        notes: Array.isArray(spec.notes) ? spec.notes : []
      },
      null,
      2
    );
  }
  function parseImport(text) {
    if (typeof text !== "string" || text.trim().length === 0) return { ok: false, reason: "bad-json" };
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_error) {
      return { ok: false, reason: "bad-json" };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, reason: "bad-json" };
    if (parsed.schemaVersion !== SCHEMA_VERSION && !IMPORTABLE_LEGACY_VERSIONS.includes(parsed.schemaVersion)) {
      return { ok: false, reason: "bad-version" };
    }
    if (!Array.isArray(parsed.notes)) return { ok: false, reason: "no-notes" };
    const notes = [];
    for (const item of parsed.notes) {
      const normalized = normalizeNote(item);
      if (normalized) notes.push(normalized);
    }
    if (notes.length === 0) return { ok: false, reason: "empty" };
    return { ok: true, notes };
  }
  function planImport(existingNotes, importedNotes) {
    const existing = Array.isArray(existingNotes) ? existingNotes : [];
    const incoming = Array.isArray(importedNotes) ? importedNotes : [];
    const existingById = /* @__PURE__ */ new Map();
    for (const note of existing) existingById.set(note.id, note);
    const deduped = /* @__PURE__ */ new Map();
    for (const note of incoming) deduped.set(note.id, note);
    const conflictIds = [];
    for (const note of deduped.values()) {
      const existingNote = existingById.get(note.id);
      if (existingNote !== void 0 && existingNote.updatedAt !== note.updatedAt) {
        conflictIds.push(note.id);
      }
    }
    return { total: deduped.size, conflictCount: conflictIds.length, conflictIds };
  }
  function applyImport(existingNotes, importedNotes, strategy) {
    const existing = Array.isArray(existingNotes) ? existingNotes : [];
    const incoming = Array.isArray(importedNotes) ? importedNotes : [];
    const merge = strategy === "skip" ? "skip" : "overwrite";
    const deduped = /* @__PURE__ */ new Map();
    for (const note of incoming) deduped.set(note.id, note);
    const byId = /* @__PURE__ */ new Map();
    for (const note of existing) byId.set(note.id, note);
    let appliedCount = 0;
    let skippedCount = 0;
    for (const note of deduped.values()) {
      const existingNote = byId.get(note.id);
      if (existingNote === void 0) {
        byId.set(note.id, note);
        appliedCount += 1;
        continue;
      }
      if (existingNote.updatedAt === note.updatedAt) {
        appliedCount += 1;
        continue;
      }
      if (merge === "overwrite") {
        byId.set(note.id, note);
        appliedCount += 1;
      } else {
        skippedCount += 1;
      }
    }
    return { notes: Array.from(byId.values()), appliedCount, skippedCount };
  }

  // src/notesStore.js
  function filterSortNotes(notes, filter) {
    const source = Array.isArray(notes) ? notes : [];
    const spec = filter && typeof filter === "object" ? filter : {};
    const keyword = typeof spec.keyword === "string" ? spec.keyword.trim().toLowerCase() : "";
    const pinnedOnly = spec.pinnedOnly === true;
    const matched = source.filter((note) => {
      if (keyword && !String(note.content || "").toLowerCase().includes(keyword)) return false;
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
  function pinnedNotesOf(notes) {
    const source = Array.isArray(notes) ? notes : [];
    return source.filter((note) => note.pinned === true).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  function createNotesStore(options) {
    const adapter = options.adapter;
    const listeners = /* @__PURE__ */ new Set();
    let snapshot = {
      notes: [],
      status: "idle",
      // idle／loading／ready／error
      error: null,
      capacityWarning: false,
      dirty: false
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
    function publish(next) {
      if (next === snapshot) return;
      const unchanged = next.status === snapshot.status && next.notes === snapshot.notes && next.error === snapshot.error && next.capacityWarning === snapshot.capacityWarning && next.dirty === snapshot.dirty;
      if (unchanged) return;
      snapshot = next;
      for (const listener of Array.from(listeners)) {
        try {
          listener(snapshot);
        } catch (error) {
          console.error("[dsh-note] store listener failed", error);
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
    async function load() {
      if (snapshot.status === "ready" || snapshot.status === "loading") return;
      publish({
        notes: [],
        status: "loading",
        error: null,
        capacityWarning: snapshot.capacityWarning,
        dirty: snapshot.dirty
      });
      try {
        await adapter.readMeta();
        const notes = await adapter.listNotes();
        publish({
          notes,
          status: "ready",
          error: null,
          capacityWarning: capacityWarningFor(notes),
          dirty: false
        });
      } catch (error) {
        publish({ notes: [], status: "error", error: reasonOf(error), capacityWarning: false, dirty: false });
      }
    }
    function applyNotes(notes) {
      publish({
        notes,
        status: "ready",
        error: null,
        capacityWarning: capacityWarningFor(notes),
        dirty: false
      });
    }
    function markPersistFailed(reason) {
      publish({ ...snapshot, dirty: true, error: reason });
    }
    async function createNote(content) {
      const now = Date.now();
      const note = {
        id: makeNoteId(),
        content: String(content == null ? "" : content),
        pinned: false,
        createdAt: now,
        updatedAt: now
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
    async function updateNote(noteId, patch) {
      const index = snapshot.notes.findIndex((item) => item.id === noteId);
      if (index < 0) return { ok: false, reason: "not-found" };
      const current = snapshot.notes[index];
      const contentChanged = patch && typeof patch.content === "string" && patch.content !== current.content;
      const pinnedChanged = patch && typeof patch.pinned === "boolean" && patch.pinned !== current.pinned;
      if (!contentChanged && !pinnedChanged) {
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
    async function togglePin(noteId) {
      const current = snapshot.notes.find((item) => item.id === noteId);
      if (!current) return { ok: false, reason: "not-found" };
      return updateNote(noteId, { pinned: current.pinned !== true });
    }
    async function importNotes(importedNotes, strategy) {
      const incoming = [];
      for (const item of Array.isArray(importedNotes) ? importedNotes : []) {
        const normalized = normalizeNote(item);
        if (normalized === null) continue;
        incoming.push(normalized);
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
      importNotes
    };
  }
  function normalizePrefs(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const language = LANGUAGE_OPTIONS.indexOf(source.language) >= 0 ? source.language : DEFAULT_PREFS.language;
    const iconSize = typeof source.iconSize === "number" && Number.isInteger(source.iconSize) && source.iconSize >= ICON_SIZE_MIN && source.iconSize <= ICON_SIZE_MAX ? source.iconSize : DEFAULT_PREFS.iconSize;
    const panelWidth = typeof source.panelWidth === "number" && Number.isInteger(source.panelWidth) && source.panelWidth >= PANEL_WIDTH_MIN && source.panelWidth <= PANEL_WIDTH_MAX ? source.panelWidth : DEFAULT_PREFS.panelWidth;
    const panelHeight = typeof source.panelHeight === "number" && Number.isInteger(source.panelHeight) && source.panelHeight >= PANEL_HEIGHT_MIN && source.panelHeight <= PANEL_HEIGHT_MAX ? source.panelHeight : DEFAULT_PREFS.panelHeight;
    return { language, iconSize, panelWidth, panelHeight };
  }
  function createPrefsStore(options) {
    const adapter = options.adapter;
    const listeners = /* @__PURE__ */ new Set();
    let snapshot = {
      language: DEFAULT_PREFS.language,
      iconSize: DEFAULT_PREFS.iconSize,
      panelWidth: DEFAULT_PREFS.panelWidth,
      panelHeight: DEFAULT_PREFS.panelHeight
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
    function publish(next) {
      if (next === snapshot) return;
      const unchanged = next.language === snapshot.language && next.iconSize === snapshot.iconSize && next.panelWidth === snapshot.panelWidth && next.panelHeight === snapshot.panelHeight;
      if (unchanged) return;
      snapshot = next;
      for (const listener of Array.from(listeners)) {
        try {
          listener(snapshot);
        } catch (error) {
          console.error("[dsh-note] prefs listener failed", error);
        }
      }
    }
    async function load() {
      try {
        const stored = await adapter.readPrefs();
        publish(normalizePrefs(stored));
      } catch (_error) {
      }
    }
    async function set(patch) {
      const next = normalizePrefs({
        ...snapshot,
        ...patch && typeof patch === "object" ? patch : {}
      });
      publish(next);
      try {
        await adapter.writePrefs(next);
        return { ok: true };
      } catch (error) {
        return { ok: false, reason: reasonOf(error) };
      }
    }
    async function reset() {
      return set({
        language: DEFAULT_PREFS.language,
        iconSize: DEFAULT_PREFS.iconSize,
        panelWidth: DEFAULT_PREFS.panelWidth,
        panelHeight: DEFAULT_PREFS.panelHeight
      });
    }
    return { getSnapshot, subscribe, load, set, reset };
  }

  // src/sendBridge.js
  function createSendBridge() {
    let actions = null;
    function setActions(next) {
      actions = next || null;
    }
    function getActions() {
      return actions;
    }
    function send(content) {
      if (!actions || typeof actions.captureInsertion !== "function" || typeof actions.insertText !== "function") {
        return { ok: false, reason: "no-input" };
      }
      const text = String(content == null ? "" : content);
      if (text.trim().length === 0) return { ok: false, reason: "empty" };
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const span = actions.captureInsertion();
          if (actions.insertText(text, span)) return { ok: true };
        } catch (_error) {
        }
      }
      return { ok: false, reason: "rejected" };
    }
    return { setActions, getActions, send };
  }

  // src/uiStore.js
  function createUiStore() {
    let state = { panelOpen: false, currentSessionId: null, activeNoteId: null };
    const listeners = /* @__PURE__ */ new Set();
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
      const unchanged = next.panelOpen === state.panelOpen && next.currentSessionId === state.currentSessionId && next.activeNoteId === state.activeNoteId;
      if (unchanged) return;
      state = next;
      for (const listener of Array.from(listeners)) {
        try {
          listener(state);
        } catch (error) {
          console.error("[dsh-note] ui listener failed", error);
        }
      }
    }
    function setPanelOpen(open) {
      publish({ ...state, panelOpen: open === true });
    }
    function setCurrentSessionId(sessionId) {
      const next = typeof sessionId === "string" && sessionId.length > 0 ? sessionId : null;
      if (state.currentSessionId === next) return;
      publish({ ...state, currentSessionId: next, activeNoteId: null });
    }
    function setActiveNoteId(noteId) {
      const next = typeof noteId === "string" && noteId.length > 0 ? noteId : null;
      publish({ ...state, activeNoteId: next });
    }
    return { getSnapshot, subscribe, setPanelOpen, setCurrentSessionId, setActiveNoteId };
  }
  function createToastSource() {
    let state = { notice: null };
    let seq = 0;
    const listeners = /* @__PURE__ */ new Set();
    function publish(next) {
      if (next === state) return;
      state = next;
      for (const listener of Array.from(listeners)) {
        try {
          listener(state);
        } catch (error) {
          console.error("[dsh-note] toast listener failed", error);
        }
      }
    }
    function report(level, key, params) {
      seq += 1;
      publish({ notice: { level: level === "error" ? "error" : "info", key, params: params || {}, seq } });
    }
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

  // src/runtime.js
  var runtime = {
    t: null,
    locale: null,
    adapter: null,
    store: null,
    prefs: null,
    ui: null,
    bridge: null,
    toast: null,
    triggerElement: null,
    editorFocusRequest: false
  };

  // src/coordination.js
  var React = __toESM(__require("react"), 1);
  function useStoreSnapshot(store) {
    return React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  }
  function overrideLanguage() {
    if (!runtime.prefs || typeof runtime.prefs.getSnapshot !== "function") return null;
    try {
      const language = runtime.prefs.getSnapshot().language;
      return language === "zh" || language === "en" ? language : null;
    } catch (_error) {
      return null;
    }
  }
  function interpolateTemplate(template, params) {
    if (typeof template !== "string") return "";
    if (!params || typeof params !== "object") return template;
    return template.replace(/\{(\w+)\}/g, (match, name) => {
      const value = params[name];
      return value === void 0 || value === null ? match : String(value);
    });
  }
  function resolveT(props) {
    const override = overrideLanguage();
    if (override !== null) {
      const dict = override === "zh" ? DICT_ZH : DICT_EN;
      return function overrideTranslate(key, params) {
        const template = dict[key] !== void 0 ? dict[key] : DICT_EN[key];
        return interpolateTemplate(template !== void 0 ? template : key, params);
      };
    }
    if (props && typeof props.t === "function") return props.t;
    if (typeof runtime.t === "function") return runtime.t;
    return function fallbackTranslate(key) {
      return key;
    };
  }
  var STORAGE_TOAST_KEYS = {
    "read-failed": "panel.storageReadFailed",
    "write-failed": "panel.storageWriteFailed",
    "corrupt": "panel.storageCorrupt",
    "unavailable": "panel.storageWriteFailed"
  };
  var SEND_TOAST_KEYS = {
    "no-input": "panel.sendNoInput",
    "empty": "panel.sendEmpty",
    "rejected": "panel.sendRejected"
  };
  var IMPORT_TOAST_KEYS = {
    "bad-json": "panel.importBadJson",
    "no-notes": "panel.importBadNotes",
    "bad-version": "panel.importBadVersion",
    "empty": "panel.importEmptyFile"
  };
  function storageToastKey(reason) {
    return STORAGE_TOAST_KEYS[reason] || "panel.storageWriteFailed";
  }
  function summarizeNote(note, t) {
    const content = String(note && note.content || "");
    const lines = content.split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length > 0) return trimmed;
    }
    return t("note.untitled");
  }
  function formatTimestamp(timestamp) {
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return "";
    let localeId;
    if (runtime.locale && typeof runtime.locale.getSnapshot === "function") {
      try {
        const snapshot = runtime.locale.getSnapshot();
        if (snapshot && typeof snapshot.active === "string" && snapshot.active.length > 0) {
          localeId = snapshot.active;
        }
      } catch (_error) {
        localeId = void 0;
      }
    }
    try {
      return localeId !== void 0 ? new Date(timestamp).toLocaleString(localeId) : new Date(timestamp).toLocaleString();
    } catch (_error) {
      try {
        return new Date(timestamp).toLocaleString();
      } catch (_innerError) {
        return "";
      }
    }
  }
  function exportFileName() {
    const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace(/[:T]/g, "");
    return "dsh-note-notes-" + stamp + ".json";
  }
  function openPanelFrom(element) {
    runtime.triggerElement = element || null;
    runtime.ui.setPanelOpen(true);
  }
  function closePanel() {
    runtime.ui.setPanelOpen(false);
    const element = runtime.triggerElement;
    runtime.triggerElement = null;
    if (element && typeof element.focus === "function") {
      try {
        element.focus();
      } catch (_error) {
      }
    }
  }
  function collectFocusables(root) {
    if (!root || typeof root.querySelectorAll !== "function") return [];
    const nodes = root.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return Array.from(nodes).filter((node) => node.offsetWidth > 0 || node.offsetHeight > 0 || node === document.activeElement);
  }
  function trapTab(event, root) {
    const items = collectFocusables(root);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const activeIndex = items.indexOf(active);
    if (event.shiftKey) {
      if (activeIndex <= 0) {
        event.preventDefault();
        last.focus();
      }
    } else if (activeIndex === -1 || active === last) {
      event.preventDefault();
      first.focus();
    }
  }
  function sendNoteToConversation(note) {
    const result = runtime.bridge.send(note ? note.content : "");
    if (result.ok) {
      runtime.toast.report("info", "panel.sendOk");
    } else {
      runtime.toast.report("error", SEND_TOAST_KEYS[result.reason] || "panel.sendRejected");
    }
  }

  // src/businessComponents.js
  var React3 = __toESM(__require("react"), 1);

  // src/components.js
  var React2 = __toESM(__require("react"), 1);
  var h = React2.createElement;
  var PLUGIN_CSS = [
    ".dn-button,.dn-icon-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;",
    "border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);",
    "color:var(--dsw-alias-label-primary);border-radius:6px;padding:4px 10px;",
    "font-size:12px;line-height:18px;cursor:pointer;font-family:inherit;}",
    ".dn-button:hover,.dn-icon-button:hover{background:var(--dsw-alias-interactive-bg-hover);}",
    ".dn-button:disabled,.dn-icon-button:disabled{opacity:0.5;cursor:default;}",
    ".dn-button:focus-visible,.dn-icon-button:focus-visible,.dn-input:focus-visible,",
    ".dn-textarea:focus-visible,.dn-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}",
    ".dn-button-primary{background:var(--dsw-alias-button-primary-fill);",
    "border-color:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-on-color);}",
    ".dn-button-primary:hover{background:var(--dsw-alias-button-primary-hover);}",
    ".dn-icon-button{padding:4px;width:26px;height:26px;}",
    ".dn-icon-danger{color:var(--dsw-alias-label-error);}",
    ".dn-input,.dn-textarea{width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);",
    "border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);",
    "font-size:12px;padding:6px 8px;font-family:inherit;}",
    ".dn-textarea{resize:vertical;}",
    ".dn-switch{display:inline-flex;align-items:center;gap:6px;background:transparent;border:none;",
    "cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;padding:2px;font-family:inherit;}",
    ".dn-switch-track{width:28px;height:16px;border-radius:8px;background:var(--dsw-alias-bg-layer-3);",
    "border:1px solid var(--dsw-alias-border-l2);position:relative;flex:none;}",
    ".dn-switch-thumb{position:absolute;top:1px;left:1px;width:12px;height:12px;border-radius:50%;",
    "background:var(--dsw-alias-label-tertiary);}",
    ".dn-switch-on{color:var(--dsw-alias-label-primary);}",
    ".dn-switch-on .dn-switch-track{background:var(--dsw-alias-brand-primary);",
    "border-color:var(--dsw-alias-brand-primary);}",
    ".dn-switch-on .dn-switch-thumb{left:13px;background:var(--dsw-alias-label-on-color);}",
    ".dn-panel-root{position:fixed;inset:0;pointer-events:auto;z-index:60;}",
    ".dn-panel-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);}",
    ".dn-panel-card{position:absolute;right:16px;bottom:16px;",
    "display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-3);",
    "border:1px solid var(--dsw-alias-border-l2);border-radius:10px;overflow:hidden;}",
    ".dn-panel-header{display:flex;align-items:center;justify-content:space-between;gap:8px;",
    "padding:10px 12px;border-bottom:1px solid var(--dsw-alias-separator-primary);}",
    ".dn-panel-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}",
    ".dn-panel-toolbar{display:flex;gap:6px;padding:8px 12px;flex-wrap:wrap;",
    "border-bottom:1px solid var(--dsw-alias-separator-primary);align-items:center;}",
    ".dn-panel-search{padding:8px 12px 0;}",
    ".dn-panel-filters{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 12px;}",
    ".dn-panel-body{flex:1;min-height:0;overflow-y:auto;position:relative;}",
    ".dn-note-list{display:flex;flex-direction:column;}",
    ".dn-row{display:flex;align-items:center;gap:6px;padding:6px 12px;",
    "border-bottom:1px solid var(--dsw-alias-separator-primary);}",
    ".dn-row-select{accent-color:var(--dsw-alias-brand-primary);flex:none;cursor:pointer;}",
    ".dn-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;background:transparent;",
    "border:none;text-align:left;cursor:pointer;color:inherit;padding:2px;font-family:inherit;}",
    ".dn-row-summary{font-size:12px;color:var(--dsw-alias-label-primary);white-space:nowrap;",
    "overflow:hidden;text-overflow:ellipsis;}",
    ".dn-row-meta{font-size:11px;color:var(--dsw-alias-label-tertiary);display:flex;gap:6px;align-items:center;flex-wrap:wrap;}",
    ".dn-row-pin{color:var(--dsw-alias-brand-primary);display:inline-flex;}",
    ".dn-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px 16px;text-align:center;}",
    ".dn-empty-title{font-size:13px;color:var(--dsw-alias-label-primary);}",
    ".dn-empty-body{font-size:12px;color:var(--dsw-alias-label-tertiary);}",
    ".dn-state{padding:20px 12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary);",
    "display:flex;flex-direction:column;gap:8px;align-items:center;}",
    ".dn-state-error{color:var(--dsw-alias-label-error);}",
    ".dn-editor{border-top:1px solid var(--dsw-alias-separator-primary);padding:10px 12px;",
    "display:flex;flex-direction:column;gap:8px;}",
    ".dn-editor-actions{display:flex;gap:6px;align-items:center;}",
    ".dn-editor-spacer{flex:1;}",
    ".dn-import-preview{margin:8px 12px;padding:8px;border:1px solid var(--dsw-alias-border-l2);",
    "border-radius:8px;background:var(--dsw-alias-bg-layer-1);font-size:12px;",
    "color:var(--dsw-alias-label-secondary);display:flex;flex-direction:column;gap:6px;}",
    ".dn-import-preview-actions{display:flex;gap:6px;flex-wrap:wrap;}",
    ".dn-toast{position:absolute;left:12px;right:12px;bottom:12px;display:flex;align-items:center;gap:8px;",
    "border:1px solid var(--dsw-alias-border-l2);border-left:3px solid var(--dsw-alias-state-success-primary);",
    "background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;",
    "padding:8px 10px;font-size:12px;z-index:70;pointer-events:auto;}",
    ".dn-toast-error{border-left-color:var(--dsw-alias-state-error-primary);}",
    ".dn-toast-fixed{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;max-width:420px;}",
    ".dn-toast-text{flex:1;}",
    ".dn-toast-close{border:none;background:transparent;color:var(--dsw-alias-label-tertiary);",
    "cursor:pointer;padding:0 2px;font-size:13px;line-height:1;}",
    ".dn-entry{display:inline-flex;align-items:center;}",
    // 纯图标入口（AC-03）：无文本子件；无边框形态（v0.1.3 优化）——透明背景，
    // hover／打开态以背景与品牌色高亮；打开态 aria-expanded 同步（无障碍不受影响）。
    ".dn-entry-button{display:inline-flex;align-items:center;border:none;background:transparent;",
    "color:var(--dsw-alias-label-secondary);border-radius:6px;",
    "padding:3px 6px;font-size:12px;cursor:pointer;font-family:inherit;}",
    ".dn-entry-button:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}",
    ".dn-entry-button-open{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-brand-primary);}",
    ".dn-entry-button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}",
    ".dn-pinned-strip{display:flex;gap:6px;overflow-x:auto;max-width:100%;padding:2px 0;}",
    ".dn-pinned-item{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--dsw-alias-border-l2);",
    "border-radius:6px;background:var(--dsw-alias-bg-layer-1);max-width:220px;flex:none;}",
    ".dn-pinned-open{display:flex;align-items:center;gap:4px;background:transparent;border:none;",
    "color:var(--dsw-alias-label-primary);font-size:12px;padding:3px 4px 3px 8px;cursor:pointer;",
    "min-width:0;font-family:inherit;}",
    ".dn-pinned-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px;}",
    ".dn-pinned-send{background:transparent;border:none;color:var(--dsw-alias-label-tertiary);",
    "cursor:pointer;padding:3px 6px;display:inline-flex;}",
    ".dn-pinned-send:hover{color:var(--dsw-alias-label-primary);}",
    ".dn-tooltip-wrap{position:relative;display:inline-flex;}",
    ".dn-tooltip{display:none;position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);",
    "white-space:nowrap;background:var(--dsw-alias-bg-layer-4);color:var(--dsw-alias-label-primary);",
    "border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:3px 8px;font-size:11px;",
    "z-index:80;pointer-events:none;}",
    ".dn-tooltip-wrap:hover .dn-tooltip,.dn-tooltip-wrap:focus-within .dn-tooltip{display:block;}",
    ".dn-confirm-root{position:absolute;inset:0;pointer-events:auto;z-index:80;}",
    ".dn-confirm-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-2);}",
    ".dn-confirm-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);",
    "width:300px;max-width:calc(100vw - 32px);background:var(--dsw-alias-bg-layer-3);",
    "border:1px solid var(--dsw-alias-border-l2);border-radius:10px;padding:14px;",
    "display:flex;flex-direction:column;gap:10px;}",
    ".dn-confirm-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}",
    ".dn-confirm-body{font-size:12px;color:var(--dsw-alias-label-secondary);margin:0;}",
    ".dn-confirm-actions{display:flex;gap:6px;justify-content:flex-end;}",
    ".dn-unsaved-dot{display:inline-block;width:6px;height:6px;border-radius:50%;",
    "background:var(--dsw-alias-state-warn-primary);flex:none;}",
    ".dn-import-conflicts{margin:0;padding-left:16px;font-size:11px;",
    "color:var(--dsw-alias-label-tertiary);}",
    ".dn-import-conflicts li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px;}",
    // 选项区（v0.2.0 FR-015～FR-017）：语言三态、图标大小与恢复默认。
    ".dn-options{display:flex;flex-direction:column;gap:14px;padding:12px;overflow-y:auto;}",
    ".dn-options-title{font-size:13px;color:var(--dsw-alias-label-primary);margin:0;}",
    ".dn-options-group{display:flex;flex-direction:column;gap:6px;}",
    // 设置项单行化（D-25）：标签与控件同行。
    ".dn-options-row{display:flex;align-items:center;gap:6px;}",
    ".dn-options-label{font-size:12px;color:var(--dsw-alias-label-secondary);flex:none;}",
    ".dn-options-select{flex:1;min-width:0;}",
    ".dn-input.dn-options-size-input{width:76px;flex:none;}",
    ".dn-options-hint{font-size:11px;color:var(--dsw-alias-label-error);}",
    ".dn-options-hint-unit{font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;}"
  ].join("");
  function PluginStyles() {
    return h("style", null, PLUGIN_CSS);
  }
  function Button(props) {
    const spec = props || {};
    const className = "dn-button" + (spec.variant === "primary" ? " dn-button-primary" : "") + (spec.className ? " " + spec.className : "");
    return h("button", {
      type: "button",
      className,
      ref: spec.ref,
      onClick: spec.onClick,
      disabled: spec.disabled === true,
      title: spec.title,
      "aria-label": spec.label
    }, spec.children != null ? spec.children : spec.label);
  }
  function IconButton(props) {
    const spec = props || {};
    return h("button", {
      type: "button",
      className: "dn-icon-button" + (spec.danger === true ? " dn-icon-danger" : ""),
      onClick: spec.onClick,
      disabled: spec.disabled === true,
      "aria-label": spec.label,
      "aria-pressed": spec.pressed == null ? void 0 : spec.pressed ? "true" : "false",
      title: spec.label
    }, spec.children);
  }
  function TextInput(props) {
    const spec = props || {};
    return h("input", {
      type: "text",
      className: "dn-input",
      value: spec.value,
      onChange: spec.onChange,
      onKeyDown: spec.onKeyDown,
      placeholder: spec.placeholder,
      "aria-label": spec.label,
      maxLength: spec.maxLength
    });
  }
  function TextArea(props) {
    const spec = props || {};
    return h("textarea", {
      ref: spec.ref,
      className: "dn-textarea",
      value: spec.value,
      onChange: spec.onChange,
      placeholder: spec.placeholder,
      "aria-label": spec.label,
      rows: spec.rows || 5
    });
  }
  function Switch(props) {
    const spec = props || {};
    const checked = spec.checked === true;
    return h(
      "button",
      {
        type: "button",
        role: "switch",
        "aria-checked": checked ? "true" : "false",
        className: "dn-switch" + (checked ? " dn-switch-on" : ""),
        onClick: spec.onChange,
        "aria-label": spec.label,
        title: spec.label
      },
      h(
        "span",
        { className: "dn-switch-track", "aria-hidden": "true" },
        h("span", { className: "dn-switch-thumb" })
      ),
      h("span", null, spec.label)
    );
  }
  function EmptyState(props) {
    const spec = props || {};
    return h(
      "div",
      { className: "dn-empty" },
      h("div", { className: "dn-empty-title" }, spec.title),
      h("div", { className: "dn-empty-body" }, spec.body),
      spec.action != null ? spec.action : null
    );
  }
  function FeedbackToast(props) {
    const spec = props || {};
    const state = useStoreSnapshot(spec.toast);
    const notice = state.notice;
    const seq = notice ? notice.seq : 0;
    const level = notice ? notice.level : "info";
    React2.useEffect(() => {
      if (seq === 0) return void 0;
      const timer = window.setTimeout(() => {
        spec.toast.dismiss();
      }, toastDurationMs(level));
      return () => {
        window.clearTimeout(timer);
      };
    }, [seq]);
    if (!notice) return null;
    return h(
      "div",
      {
        className: "dn-toast" + (spec.variant === "fixed" ? " dn-toast-fixed" : "") + (notice.level === "error" ? " dn-toast-error" : ""),
        role: notice.level === "error" ? "alert" : "status"
      },
      h("span", { className: "dn-toast-text" }, spec.t(notice.key, notice.params)),
      h("button", {
        type: "button",
        className: "dn-toast-close",
        "aria-label": spec.t("panel.toastDismiss"),
        onClick: () => spec.toast.dismiss()
      }, "×")
    );
  }
  function NumberInputField(props) {
    const spec = props || {};
    const [draft, setDraft] = React2.useState(String(spec.value));
    React2.useEffect(() => {
      setDraft(String(spec.value));
    }, [spec.value]);
    function commit() {
      const raw = String(draft == null ? "" : draft).trim();
      const parsed = Number(raw);
      const min = typeof spec.min === "number" ? spec.min : ICON_SIZE_MIN;
      const max = typeof spec.max === "number" ? spec.max : ICON_SIZE_MAX;
      const valid = raw !== "" && Number.isInteger(parsed) && parsed >= min && parsed <= max;
      if (valid) {
        spec.onCommit(parsed);
      } else {
        if (typeof spec.onInvalid === "function") spec.onInvalid(raw);
        setDraft(String(spec.value));
      }
    }
    return h("input", {
      type: "number",
      className: "dn-input dn-options-size-input",
      value: draft,
      min: spec.min,
      max: spec.max,
      step: 1,
      "aria-label": spec.label,
      onChange: (event) => setDraft(event.currentTarget.value),
      onBlur: commit,
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }
    });
  }
  function OptionsView(props) {
    const spec = props || {};
    const t = spec.t;
    const prefs = spec.prefs && typeof spec.prefs === "object" ? spec.prefs : DEFAULT_PREFS;
    const [sizeHint, setSizeHint] = React2.useState(null);
    const [panelHint, setPanelHint] = React2.useState(null);
    const language = typeof prefs.language === "string" ? prefs.language : DEFAULT_PREFS.language;
    const iconSize = typeof prefs.iconSize === "number" ? prefs.iconSize : DEFAULT_PREFS.iconSize;
    const panelWidth = typeof prefs.panelWidth === "number" ? prefs.panelWidth : DEFAULT_PREFS.panelWidth;
    const panelHeight = typeof prefs.panelHeight === "number" ? prefs.panelHeight : DEFAULT_PREFS.panelHeight;
    const languageOptions = [
      { value: "auto", label: t("options.languageAuto") },
      { value: "zh", label: t("options.languageZh") },
      { value: "en", label: t("options.languageEn") }
    ];
    return h(
      "div",
      { className: "dn-options", role: "group", "aria-label": t("options.title") },
      h("h3", { className: "dn-options-title" }, t("options.title")),
      // 语言组（FR-016；D-24 下拉、D-25 标签与控件同行）：三态选项，选择即提交；
      // 覆盖范围仅插件 UI（裁决 1c）。原生 select 自带键盘可达与列表语义。
      h(
        "div",
        { className: "dn-options-row" },
        h("span", { className: "dn-options-label" }, t("options.language")),
        h(
          "select",
          {
            className: "dn-input dn-options-select",
            value: language,
            "aria-label": t("options.language"),
            onChange: (event) => {
              setSizeHint(null);
              setPanelHint(null);
              spec.onSet({ language: event.currentTarget.value });
            }
          },
          languageOptions.map((option) => h("option", { key: option.value, value: option.value }, option.label))
        )
      ),
      // 图标大小组（FR-017；D-25 标签与输入行同行）：数字输入；非法值回落默认
      // 并内联提示（Q-12／D-21）；恢复默认按钮与该设置同行（D-24 修订；写穿语义同 set）。
      h(
        "div",
        { className: "dn-options-group" },
        h(
          "div",
          { className: "dn-options-row" },
          h("span", { className: "dn-options-label" }, t("options.iconSize")),
          h(NumberInputField, {
            value: iconSize,
            min: ICON_SIZE_MIN,
            max: ICON_SIZE_MAX,
            label: t("options.iconSize"),
            onCommit: (value) => {
              setSizeHint(null);
              spec.onSet({ iconSize: value });
            },
            onInvalid: () => {
              setSizeHint(t("options.iconSizeInvalid", { size: DEFAULT_PREFS.iconSize }));
            }
          }),
          h(
            "span",
            { className: "dn-options-hint-unit" },
            t("options.iconSizeHint", { min: ICON_SIZE_MIN, max: ICON_SIZE_MAX })
          ),
          h(Button, {
            label: t("options.restoreDefaults"),
            onClick: () => {
              setSizeHint(null);
              setPanelHint(null);
              spec.onRestore();
            }
          })
        ),
        sizeHint != null ? h("span", { className: "dn-options-hint", role: "status" }, sizeHint) : null
      ),
      // 面板大小组（FR-020；D-30 取值）：宽／高数字输入（与图标大小同款式，D-25 标签与控件同行）；
      // 非法值回落默认并内联提示；高取代 72vh 上限（固定像素）。
      h(
        "div",
        { className: "dn-options-group" },
        h(
          "div",
          { className: "dn-options-row" },
          h("span", { className: "dn-options-label" }, t("options.panelWidth")),
          h(NumberInputField, {
            value: panelWidth,
            min: PANEL_WIDTH_MIN,
            max: PANEL_WIDTH_MAX,
            label: t("options.panelWidth"),
            onCommit: (value) => {
              setPanelHint(null);
              spec.onSet({ panelWidth: value });
            },
            onInvalid: () => {
              setPanelHint(t("options.panelSizeInvalid", { size: DEFAULT_PREFS.panelWidth }));
            }
          }),
          h(
            "span",
            { className: "dn-options-hint-unit" },
            t("options.panelSizeHint", { min: PANEL_WIDTH_MIN, max: PANEL_WIDTH_MAX })
          )
        ),
        h(
          "div",
          { className: "dn-options-row" },
          h("span", { className: "dn-options-label" }, t("options.panelHeight")),
          h(NumberInputField, {
            value: panelHeight,
            min: PANEL_HEIGHT_MIN,
            max: PANEL_HEIGHT_MAX,
            label: t("options.panelHeight"),
            onCommit: (value) => {
              setPanelHint(null);
              spec.onSet({ panelHeight: value });
            },
            onInvalid: () => {
              setPanelHint(t("options.panelSizeInvalid", { size: DEFAULT_PREFS.panelHeight }));
            }
          }),
          h(
            "span",
            { className: "dn-options-hint-unit" },
            t("options.panelSizeHint", { min: PANEL_HEIGHT_MIN, max: PANEL_HEIGHT_MAX })
          )
        ),
        panelHint != null ? h("span", { className: "dn-options-hint", role: "status" }, panelHint) : null
      )
    );
  }
  function Panel(props) {
    const spec = props || {};
    if (spec.open !== true) return null;
    return h(
      "div",
      { className: "dn-panel-root", ref: spec.rootRef, tabIndex: -1, onKeyDown: spec.onKeyDown },
      h(PluginStyles),
      h("div", { className: "dn-panel-mask", "aria-hidden": "true", onClick: spec.onClose }),
      h(
        "section",
        {
          ref: spec.cardRef,
          className: "dn-panel-card",
          style: spec.cardStyle,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": spec.title
        },
        h(
          "div",
          { className: "dn-panel-header" },
          h("h2", { className: "dn-panel-title" }, spec.title),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: "4px" } },
            spec.headerActions != null ? spec.headerActions : null,
            h(IconButton, { label: spec.closeLabel, onClick: spec.onClose }, h(CloseGlyphIcon, { size: 13 }))
          )
        ),
        spec.children != null ? spec.children : null
      ),
      spec.overlay != null ? spec.overlay : null
    );
  }
  function ConfirmDialog(props) {
    const spec = props || {};
    const cardRef = React2.useRef(null);
    const cancelRef = React2.useRef(null);
    React2.useEffect(() => {
      if (cancelRef.current) cancelRef.current.focus();
    }, []);
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        spec.onCancel();
        return;
      }
      if (event.key === "Tab") {
        event.stopPropagation();
        trapTab(event, cardRef.current);
      }
    }
    return h(
      "div",
      { className: "dn-confirm-root", tabIndex: -1, onKeyDown: handleKeyDown },
      h("div", { className: "dn-confirm-mask", "aria-hidden": "true", onClick: spec.onCancel }),
      h(
        "section",
        {
          ref: cardRef,
          className: "dn-confirm-card",
          role: "alertdialog",
          "aria-modal": "true",
          "aria-label": spec.title
        },
        h("h3", { className: "dn-confirm-title" }, spec.title),
        h("p", { className: "dn-confirm-body" }, spec.body),
        h(
          "div",
          { className: "dn-confirm-actions" },
          h(Button, { ref: cancelRef, label: spec.cancelLabel, onClick: spec.onCancel }),
          h(Button, { variant: "primary", label: spec.confirmLabel, onClick: spec.onConfirm })
        )
      )
    );
  }
  function NoteBrandIcon(props) {
    const size = props && props.size || 14;
    return h(
      "svg",
      {
        viewBox: "0 0 64 64",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", { d: "M12 6h34a4 4 0 0 1 4 4v32L36 58H12a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z", fill: "#ffd666" }),
      h("path", { d: "M50 42 36 58V42z", fill: "#f0b429" }),
      h("path", { d: "M18 20h22M18 28h22M18 36h13", fill: "none", stroke: "#8c6d1f", strokeWidth: 3, strokeLinecap: "round" })
    );
  }
  function PinGlyphIcon(props) {
    const size = props && props.size || 13;
    return h(
      "svg",
      {
        viewBox: "0 0 16 16",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", { d: "M8 1.5v5.5M5.5 7h5l-1 4.5h-3zM8 11.5V14.5", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" })
    );
  }
  function SendGlyphIcon(props) {
    const size = props && props.size || 13;
    return h(
      "svg",
      {
        viewBox: "0 0 16 16",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", { d: "M2 8l12-5.5-4.5 11.5-2.5-4.2z", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinejoin: "round" })
    );
  }
  function CloseGlyphIcon(props) {
    const size = props && props.size || 13;
    return h(
      "svg",
      {
        viewBox: "0 0 16 16",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", { d: "M4 4l8 8M12 4l-8 8", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" })
    );
  }
  function TrashGlyphIcon(props) {
    const size = props && props.size || 13;
    return h(
      "svg",
      {
        viewBox: "0 0 16 16",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", { d: "M3 4.5h10M6.5 4.5V2.5h3v2M5 4.5l0.8 9h4.4l0.8-9", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" })
    );
  }
  function SettingsGlyphIcon(props) {
    const size = props && props.size || 14;
    return h(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: size,
        height: size,
        "aria-hidden": true,
        style: { display: "block", flex: "none" }
      },
      h("path", {
        d: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61L19.14 12.94zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
        fill: "currentColor"
      })
    );
  }

  // src/businessComponents.js
  var h2 = React3.createElement;
  function ListRow(props) {
    const spec = props || {};
    const note = spec.note;
    const t = spec.t;
    return h2(
      "div",
      { className: "dn-row", role: "listitem" },
      h2("input", {
        type: "checkbox",
        className: "dn-row-select",
        checked: spec.selected === true,
        onChange: () => spec.onSelect(note.id),
        "aria-label": t("panel.rowSelect")
      }),
      h2(
        "button",
        {
          type: "button",
          className: "dn-row-main",
          onClick: () => spec.onOpen(note.id)
        },
        h2("span", { className: "dn-row-summary" }, summarizeNote(note, t)),
        h2(
          "span",
          { className: "dn-row-meta" },
          note.pinned === true ? h2("span", { className: "dn-row-pin", title: t("panel.rowPin") }, h2(PinGlyphIcon, { size: 11 })) : null,
          h2("span", null, formatTimestamp(note.updatedAt))
        )
      ),
      h2(IconButton, {
        label: note.pinned === true ? t("panel.rowUnpin") : t("panel.rowPin"),
        pressed: note.pinned === true,
        onClick: () => spec.onTogglePin(note.id)
      }, h2(PinGlyphIcon, { size: 13 })),
      h2(IconButton, {
        label: t("panel.rowSend"),
        onClick: () => spec.onSend(note)
      }, h2(SendGlyphIcon, { size: 13 })),
      h2(IconButton, {
        label: t("panel.rowDelete"),
        danger: true,
        onClick: (event) => spec.onDelete(note.id, event.currentTarget)
      }, h2(TrashGlyphIcon, { size: 13 }))
    );
  }
  function NoteEditor(props) {
    const spec = props || {};
    const t = spec.t;
    const areaRef = React3.useRef(null);
    React3.useEffect(() => {
      if (runtime.editorFocusRequest && areaRef.current) {
        runtime.editorFocusRequest = false;
        areaRef.current.focus();
      }
    }, []);
    const hasUnsaved = spec.hasUnsaved === true;
    return h2(
      "div",
      { className: "dn-editor" },
      h2(TextArea, {
        ref: areaRef,
        value: spec.draft,
        onChange: spec.onDraftChange,
        placeholder: t("panel.editorPlaceholder"),
        label: t("panel.editorLabel"),
        rows: 5
      }),
      h2(
        "div",
        { className: "dn-editor-actions" },
        h2(Switch, {
          checked: spec.note && spec.note.pinned === true,
          label: t("panel.pin"),
          onChange: spec.onTogglePin
        }),
        h2("span", { className: "dn-editor-spacer" }),
        h2(Button, { label: t("panel.delete"), onClick: spec.onDelete }),
        h2(Button, { label: t("panel.rowSend"), onClick: spec.onSend }),
        h2(Button, {
          variant: "primary",
          label: hasUnsaved ? t("panel.saveUnsaved") : t("panel.save"),
          onClick: spec.onSave,
          // 未保存指示：可见圆点（aria-hidden）＋aria 文本区分（AC-02）。
          children: hasUnsaved ? [h2("span", { key: "unsaved-dot", className: "dn-unsaved-dot", "aria-hidden": "true" }), t("panel.save")] : null
        }),
        h2(IconButton, { label: t("panel.closeEditor"), onClick: spec.onClose }, h2(CloseGlyphIcon, { size: 13 }))
      )
    );
  }
  function NoteEntryButton(props) {
    const spec = props || {};
    const t = resolveT(spec);
    const ui = runtime.ui;
    const uiState = useStoreSnapshot(ui);
    const prefsState = useStoreSnapshot(runtime.prefs);
    const iconSize = prefsState && Number.isInteger(prefsState.iconSize) ? prefsState.iconSize : DEFAULT_PREFS.iconSize;
    const sessionId = typeof spec.sessionId === "string" ? spec.sessionId : null;
    const inputActions = spec.inputActions || null;
    React3.useEffect(() => {
      if (sessionId) {
        ui.setCurrentSessionId(sessionId);
        runtime.store.load();
      }
    }, [sessionId]);
    React3.useEffect(() => {
      runtime.bridge.setActions(inputActions);
    }, [inputActions]);
    const open = uiState.panelOpen === true;
    const Portal = typeof spec.useDocumentPortal === "function" ? spec.useDocumentPortal() : null;
    const toastNode = open ? null : h2(FeedbackToast, { toast: runtime.toast, t, variant: "fixed" });
    return h2(
      "div",
      { className: "dn-entry" },
      h2(PluginStyles),
      h2(
        "button",
        {
          type: "button",
          className: "dn-entry-button" + (open ? " dn-entry-button-open" : ""),
          "aria-expanded": open ? "true" : "false",
          "aria-label": t("entry.label"),
          title: t("entry.tooltip"),
          onClick: (event) => {
            if (open) closePanel();
            else openPanelFrom(event.currentTarget);
          }
        },
        // 纯图标（AC-03）：无障碍名称经 aria-label 承载，不再内联可见文本；
        // 品牌字形（v0.1.3 优化）：与插件图标同形，状态高亮由按钮背景承载；
        // 尺寸可配（FR-017）：读设置快照，默认 20（v0.1.3 终态值）。
        h2(NoteBrandIcon, { size: iconSize })
      ),
      toastNode != null ? Portal != null ? h2(Portal, null, toastNode) : toastNode : null
    );
  }
  function PinnedStrip(props) {
    const spec = props || {};
    const t = resolveT(spec);
    const ui = runtime.ui;
    const notesState = useStoreSnapshot(runtime.store);
    useStoreSnapshot(runtime.prefs);
    const sessionId = typeof spec.sessionId === "string" ? spec.sessionId : null;
    const inputActions = spec.inputActions || null;
    React3.useEffect(() => {
      if (sessionId) ui.setCurrentSessionId(sessionId);
    }, [sessionId]);
    React3.useEffect(() => {
      runtime.bridge.setActions(inputActions);
    }, [inputActions]);
    const pinned = pinnedNotesOf(notesState.notes).slice(0, PINNED_STRIP_LIMIT);
    if (pinned.length === 0) return null;
    return h2(
      "div",
      { className: "dn-pinned-strip", role: "list", "aria-label": t("strip.label") },
      h2(PluginStyles),
      pinned.map((note) => h2(
        "div",
        { className: "dn-pinned-item", key: note.id, role: "listitem" },
        h2("button", {
          type: "button",
          className: "dn-pinned-open",
          title: summarizeNote(note, t),
          onClick: (event) => {
            openPanelFrom(event.currentTarget);
            ui.setActiveNoteId(note.id);
          }
        }, h2("span", { className: "dn-pinned-text" }, summarizeNote(note, t))),
        h2("button", {
          type: "button",
          className: "dn-pinned-send",
          "aria-label": t("panel.rowSend"),
          title: t("panel.rowSend"),
          onClick: () => sendNoteToConversation(note)
        }, h2(SendGlyphIcon, { size: 13 }))
      ))
    );
  }
  function NotePanel(props) {
    const spec = props || {};
    const t = resolveT(spec);
    const ui = runtime.ui;
    const store = runtime.store;
    const toast = runtime.toast;
    const uiState = useStoreSnapshot(ui);
    const notesState = useStoreSnapshot(store);
    const prefsState = useStoreSnapshot(runtime.prefs);
    const panelOpen = uiState.panelOpen === true;
    const sessionId = typeof uiState.currentSessionId === "string" ? uiState.currentSessionId : null;
    const activeNoteId = typeof uiState.activeNoteId === "string" ? uiState.activeNoteId : null;
    const activeNote = activeNoteId ? notesState.notes.find((note) => note.id === activeNoteId) || null : null;
    const [keywordInput, setKeywordInput] = React3.useState("");
    const [keyword, setKeyword] = React3.useState("");
    const [pinnedOnly, setPinnedOnly] = React3.useState(false);
    const [selectedIds, setSelectedIds] = React3.useState(() => /* @__PURE__ */ new Set());
    const [importPreview, setImportPreview] = React3.useState(null);
    const [draft, setDraft] = React3.useState("");
    const [confirmDeleteId, setConfirmDeleteId] = React3.useState(null);
    const [optionsOpen, setOptionsOpen] = React3.useState(false);
    const rootRef = React3.useRef(null);
    const cardRef = React3.useRef(null);
    const fileInputRef = React3.useRef(null);
    const unsavedRef = React3.useRef(null);
    const deleteTriggerRef = React3.useRef(null);
    React3.useEffect(() => {
      const timer = window.setTimeout(() => {
        setKeyword(keywordInput);
      }, SEARCH_DEBOUNCE_MS);
      return () => {
        window.clearTimeout(timer);
      };
    }, [keywordInput]);
    React3.useEffect(() => {
      if (panelOpen) store.load();
    }, [panelOpen]);
    React3.useEffect(() => {
      if (panelOpen && rootRef.current) rootRef.current.focus();
    }, [panelOpen]);
    React3.useEffect(() => {
      if (panelOpen) return void 0;
      setKeywordInput("");
      setKeyword("");
      setPinnedOnly(false);
      setOptionsOpen(false);
      setSelectedIds((previous) => previous.size === 0 ? previous : /* @__PURE__ */ new Set());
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
    React3.useEffect(() => {
      setSelectedIds((previous) => previous.size === 0 ? previous : /* @__PURE__ */ new Set());
    }, [sessionId]);
    React3.useEffect(() => {
      flushUnsaved();
      const note = activeNoteId ? notesState.notes.find((item) => item.id === activeNoteId) || null : null;
      setDraft(note ? String(note.content || "") : "");
    }, [activeNoteId]);
    React3.useEffect(() => {
      if (!activeNote) return void 0;
      if (draft === String(activeNote.content || "")) {
        unsavedRef.current = null;
        return void 0;
      }
      unsavedRef.current = { noteId: activeNote.id, content: draft };
      const timer = window.setTimeout(() => {
        flushUnsaved();
      }, AUTO_SAVE_DEBOUNCE_MS);
      return () => {
        window.clearTimeout(timer);
      };
    }, [draft, activeNoteId]);
    React3.useEffect(() => {
      if (panelOpen && notesState.capacityWarning) toast.report("info", "panel.storageCapacity");
    }, [panelOpen, notesState.capacityWarning]);
    function resetFilters() {
      setKeywordInput("");
      setKeyword("");
      setPinnedOnly(false);
    }
    async function handleNew() {
      const result = await store.createNote("");
      if (result.ok) {
        runtime.editorFocusRequest = true;
        ui.setActiveNoteId(result.note.id);
      } else {
        toast.report("error", storageToastKey(result.reason));
      }
    }
    function flushUnsaved() {
      const pending = unsavedRef.current;
      unsavedRef.current = null;
      if (!pending) return Promise.resolve();
      return store.updateNote(pending.noteId, { content: pending.content });
    }
    async function discardEmptyNote(noteId) {
      const note = store.getSnapshot().notes.find((item) => item.id === noteId);
      if (!note) return;
      if (String(note.content || "").trim().length > 0) return;
      await store.deleteNote(noteId);
      if (ui.getSnapshot().activeNoteId === noteId) ui.setActiveNoteId(null);
      setSelectedIds((previous) => {
        if (!previous.has(noteId)) return previous;
        const next = new Set(previous);
        next.delete(noteId);
        return next;
      });
    }
    async function handleSave() {
      if (!activeNote) return;
      unsavedRef.current = null;
      const result = await store.updateNote(activeNote.id, { content: draft });
      if (result.ok) toast.report("info", "panel.saved");
      else toast.report("error", storageToastKey(result.reason));
    }
    function handleEditorSend() {
      if (!activeNote) return;
      flushUnsaved();
      sendNoteToConversation({ id: activeNote.id, content: draft });
    }
    function handleCloseEditor() {
      const noteId = activeNoteId;
      flushUnsaved().then(() => {
        if (noteId) discardEmptyNote(noteId);
      });
      ui.setActiveNoteId(null);
    }
    function requestDelete(noteId, triggerElement) {
      deleteTriggerRef.current = triggerElement || null;
      setConfirmDeleteId(noteId);
    }
    function restoreDeleteFocus() {
      const element = deleteTriggerRef.current;
      deleteTriggerRef.current = null;
      if (element && typeof element.focus === "function") {
        try {
          element.focus();
        } catch (_error) {
        }
      }
    }
    function handleCancelDelete() {
      setConfirmDeleteId(null);
      restoreDeleteFocus();
    }
    function handleConfirmDelete() {
      const noteId = confirmDeleteId;
      setConfirmDeleteId(null);
      restoreDeleteFocus();
      if (noteId) handleDelete(noteId);
    }
    async function handleDelete(noteId) {
      const result = await store.deleteNote(noteId);
      if (result.ok) {
        if (activeNoteId === noteId) ui.setActiveNoteId(null);
        setSelectedIds((previous) => {
          const next = new Set(previous);
          next.delete(noteId);
          return next;
        });
        toast.report("info", "panel.deleted");
      } else {
        toast.report("error", storageToastKey(result.reason));
      }
    }
    async function handleTogglePin(noteId) {
      const result = await store.togglePin(noteId);
      if (!result.ok && result.reason !== "not-found") toast.report("error", storageToastKey(result.reason));
    }
    function handleToggleSelect(noteId) {
      setSelectedIds((previous) => {
        const next = new Set(previous);
        if (next.has(noteId)) next.delete(noteId);
        else next.add(noteId);
        return next;
      });
    }
    function handleExport() {
      const allNotes2 = notesState.notes;
      const selected = allNotes2.filter((note) => selectedIds.has(note.id));
      const exportNotes = selected.length > 0 ? selected : allNotes2;
      if (exportNotes.length === 0) {
        toast.report("error", "panel.exportEmpty");
        return;
      }
      try {
        const text = serializeExport({ notes: exportNotes });
        const blob = new Blob([text], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = exportFileName();
        anchor.click();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1e3);
        toast.report("info", "panel.exportOk", { count: exportNotes.length });
      } catch (_error) {
        toast.report("error", "panel.exportFailed");
      }
    }
    function handleImportFileChange(event) {
      const input = event.currentTarget;
      const file = input.files && input.files.length > 0 ? input.files[0] : null;
      input.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseImport(typeof reader.result === "string" ? reader.result : "");
        if (!parsed.ok) {
          toast.report("error", IMPORT_TOAST_KEYS[parsed.reason] || "panel.importBadJson");
          return;
        }
        const plan = planImport(store.getSnapshot().notes, parsed.notes);
        setImportPreview({ notes: parsed.notes, plan });
      };
      reader.onerror = () => {
        toast.report("error", "panel.importReadFailed");
      };
      reader.readAsText(file);
    }
    async function handleApplyImport(strategy) {
      if (!importPreview) return;
      const result = await store.importNotes(importPreview.notes, strategy);
      if (result.ok) {
        toast.report("info", "panel.importOk", { applied: result.applied, skipped: result.skipped });
        setSelectedIds(/* @__PURE__ */ new Set());
      } else {
        toast.report("error", storageToastKey(result.reason));
      }
      setImportPreview(null);
    }
    function handleRootKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (optionsOpen) {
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
      if (event.key === "Tab") {
        trapTab(event, cardRef.current || rootRef.current);
      }
    }
    function handleMaskClose() {
      closePanel();
    }
    function handleSetPrefs(patch) {
      runtime.prefs.set(patch).then((result) => {
        if (!result.ok) toast.report("error", storageToastKey(result.reason));
      });
    }
    function handleRestoreDefaults() {
      runtime.prefs.reset().then((result) => {
        if (!result.ok) toast.report("error", storageToastKey(result.reason));
      });
    }
    if (!panelOpen) return null;
    const allNotes = notesState.notes;
    const visible = filterSortNotes(allNotes, { keyword, pinnedOnly });
    const filtersActive = keyword.length > 0 || pinnedOnly;
    const exportLabel = selectedIds.size > 0 ? t("panel.exportSelected", { count: selectedIds.size }) : t("panel.exportAll", { count: allNotes.length });
    function renderBody() {
      if (notesState.status === "idle" || notesState.status === "loading") {
        return h2("div", { className: "dn-state" }, t("panel.loading"));
      }
      if (notesState.status === "error") {
        return h2(
          "div",
          { className: "dn-state dn-state-error" },
          h2("span", null, t("panel.errorTitle")),
          h2(Button, { label: t("panel.retry"), onClick: () => store.load() })
        );
      }
      if (allNotes.length === 0) {
        return h2(EmptyState, {
          title: t("panel.emptyTitle"),
          body: t("panel.emptyBody"),
          action: h2(Button, { variant: "primary", label: t("panel.new"), onClick: handleNew })
        });
      }
      if (visible.length === 0) {
        return h2(EmptyState, {
          title: t("panel.emptySearchTitle"),
          body: t("panel.emptySearchBody"),
          action: h2(Button, { label: t("panel.filterReset"), onClick: resetFilters })
        });
      }
      return h2(
        "div",
        { className: "dn-note-list", role: "list" },
        visible.map((note) => h2(ListRow, {
          key: note.id,
          note,
          t,
          selected: selectedIds.has(note.id),
          onSelect: handleToggleSelect,
          onOpen: (noteId) => ui.setActiveNoteId(noteId),
          onTogglePin: handleTogglePin,
          onDelete: requestDelete,
          onSend: sendNoteToConversation
        }))
      );
    }
    function renderCardBody() {
      return [
        // 操作区：新建、导入、导出（FR-003、FR-012、FR-013）；v0.3.0 操作已全局，去 !sessionId 禁用守卫
        h2(
          "div",
          { className: "dn-panel-toolbar", key: "card-toolbar" },
          h2(Button, { variant: "primary", label: t("panel.new"), onClick: handleNew }),
          h2(Button, {
            label: t("panel.import"),
            onClick: () => {
              if (fileInputRef.current) fileInputRef.current.click();
            }
          }),
          h2(Button, { label: exportLabel, onClick: handleExport, disabled: allNotes.length === 0 }),
          h2("input", {
            ref: fileInputRef,
            type: "file",
            accept: "application/json,.json",
            style: { display: "none" },
            "aria-label": t("panel.import"),
            onChange: handleImportFileChange
          })
        ),
        // 搜索区（FR-009）
        h2(
          "div",
          { className: "dn-panel-search", key: "card-search" },
          h2(TextInput, {
            value: keywordInput,
            onChange: (event) => setKeywordInput(event.currentTarget.value),
            placeholder: t("panel.searchPlaceholder"),
            label: t("panel.searchPlaceholder")
          })
        ),
        // 筛选区（FR-010；标签筛选随 v0.1.3／AC-04 移除）
        h2(
          "div",
          { className: "dn-panel-filters", key: "card-filters" },
          h2(Switch, {
            checked: pinnedOnly,
            label: t("panel.filterPinned"),
            onChange: () => setPinnedOnly(!pinnedOnly)
          }),
          filtersActive ? h2(Button, { label: t("panel.filterReset"), onClick: resetFilters }) : null
        ),
        // 导入预览区（FR-013）：数量、冲突明细（UX-006）与策略动作。
        importPreview != null ? h2(
          "div",
          { className: "dn-import-preview", role: "group", "aria-label": t("panel.import"), key: "card-import-preview" },
          h2("span", null, t("panel.importPreview", {
            count: importPreview.plan.total,
            conflicts: importPreview.plan.conflictCount
          })),
          importPreview.plan.conflictCount > 0 ? h2(
            "ul",
            { className: "dn-import-conflicts", "aria-label": t("panel.importConflictList") },
            importPreview.plan.conflictIds.map((id) => {
              const incoming = importPreview.notes.find((note) => note.id === id);
              return h2("li", { key: id }, incoming ? summarizeNote(incoming, t) : id);
            })
          ) : null,
          h2(
            "div",
            { className: "dn-import-preview-actions" },
            h2(Button, { variant: "primary", label: t("panel.importOverwrite"), onClick: () => handleApplyImport("overwrite") }),
            h2(Button, { label: t("panel.importSkip"), onClick: () => handleApplyImport("skip") }),
            h2(Button, { label: t("panel.importCancel"), onClick: () => setImportPreview(null) })
          )
        ) : null,
        // 列表区（FR-006）
        h2("div", { className: "dn-panel-body", key: "card-body" }, renderBody()),
        // 编辑区（FR-004、FR-007、FR-014；自动保存 AC-02、删除确认 AC-01）
        activeNote != null ? h2(NoteEditor, {
          key: activeNote.id,
          note: activeNote,
          draft,
          hasUnsaved: draft !== String(activeNote.content || ""),
          t,
          onDraftChange: (event) => setDraft(event.currentTarget.value),
          onTogglePin: () => handleTogglePin(activeNote.id),
          onSave: handleSave,
          onDelete: (event) => requestDelete(activeNote.id, event && event.currentTarget),
          onSend: handleEditorSend,
          onClose: handleCloseEditor
        }) : null
      ];
    }
    const panelCardStyle = {
      width: (Number.isInteger(prefsState.panelWidth) ? prefsState.panelWidth : DEFAULT_PREFS.panelWidth) + "px",
      maxHeight: (Number.isInteger(prefsState.panelHeight) ? prefsState.panelHeight : DEFAULT_PREFS.panelHeight) + "px"
    };
    return h2(Panel, {
      open: panelOpen,
      onClose: handleMaskClose,
      title: t("panel.title"),
      closeLabel: t("panel.close"),
      // 选项区入口（FR-015）：设置图标按钮，切换选项视图（HLD 4.2）。
      headerActions: h2(IconButton, {
        label: t("options.settings"),
        pressed: optionsOpen,
        onClick: () => setOptionsOpen(!optionsOpen)
      }, h2(SettingsGlyphIcon, { size: 14 })),
      rootRef,
      cardRef,
      cardStyle: panelCardStyle,
      onKeyDown: handleRootKeyDown,
      // 删除轻确认对话框（AC-01／D-08）：根级叠加层，独立于卡片。
      overlay: confirmDeleteId != null ? h2(ConfirmDialog, {
        title: t("panel.confirmDeleteTitle"),
        body: t("panel.confirmDeleteBody"),
        confirmLabel: t("panel.confirmDeleteConfirm"),
        cancelLabel: t("panel.confirmDeleteCancel"),
        onConfirm: handleConfirmDelete,
        onCancel: handleCancelDelete
      }) : null,
      children: h2(
        "div",
        { className: "dn-panel-card-body", style: { display: "flex", flexDirection: "column", minHeight: 0 } },
        // 选项视图（FR-015～FR-017）：开启时替换列表视图面；提示条两模式均可见。
        optionsOpen ? h2(OptionsView, {
          t,
          prefs: prefsState,
          onSet: handleSetPrefs,
          onRestore: handleRestoreDefaults
        }) : renderCardBody(),
        // 面板内提示条
        h2(FeedbackToast, { toast, t, variant: "panel" })
      )
    });
  }

  // src/index.js
  var inject = ["slots", "locale"];
  function apply(ctx) {
    ctx.effect(
      () => ctx.locale.register(LOCALE_NS, { en: DICT_EN, zh: DICT_ZH }),
      "dsh-note: locale dictionaries"
    );
    runtime.locale = ctx.locale;
    runtime.t = ctx.locale.bind(LOCALE_NS);
    runtime.adapter = createStorageAdapter();
    runtime.store = createNotesStore({ adapter: runtime.adapter });
    runtime.prefs = createPrefsStore({ adapter: runtime.adapter });
    runtime.ui = createUiStore();
    runtime.bridge = createSendBridge();
    runtime.toast = createToastSource();
    runtime.prefs.load();
    ctx.slots.inject(SLOT_INPUT_RIGHT, () => ctx.slots.register({
      name: SLOT_INPUT_RIGHT,
      id: ID_ENTRY,
      order: ORDER_ENTRY,
      label: () => typeof runtime.t === "function" ? runtime.t("entry.label") : "entry.label",
      locale: LOCALE_NS
    }, NoteEntryButton));
    ctx.slots.inject(SLOT_DOCK, () => ctx.slots.register({
      name: SLOT_DOCK,
      id: ID_STRIP,
      order: ORDER_STRIP,
      label: () => typeof runtime.t === "function" ? runtime.t("strip.label") : "strip.label",
      locale: LOCALE_NS
    }, PinnedStrip));
    ctx.slots.inject(SLOT_OVERLAY, () => ctx.slots.register({
      name: SLOT_OVERLAY,
      id: ID_PANEL,
      order: ORDER_PANEL,
      label: () => typeof runtime.t === "function" ? runtime.t("panel.title") : "panel.title",
      locale: LOCALE_NS
    }, NotePanel));
  }
  var __dshNote = {
    META_KEY,
    NOTES_KEY,
    SESSION_KEY_PREFIX,
    SCHEMA_VERSION,
    IMPORTABLE_LEGACY_VERSIONS,
    CAPACITY_LIMIT_BYTES,
    SEARCH_DEBOUNCE_MS,
    AUTO_SAVE_DEBOUNCE_MS,
    PINNED_STRIP_LIMIT,
    INFO_TOAST_MS,
    ERROR_TOAST_MS,
    toastDurationMs,
    PREFS_KEY,
    DEFAULT_PREFS,
    ICON_SIZE_MIN,
    ICON_SIZE_MAX,
    PANEL_WIDTH_MIN,
    PANEL_WIDTH_MAX,
    PANEL_HEIGHT_MIN,
    PANEL_HEIGHT_MAX,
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
    runtime
  };
  return __toCommonJS(index_exports);
})();

    return __dshNoteBundle;
  },
});
