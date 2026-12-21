/**
 * 分段 9：注册层（HLD 4.5；T-038 拆分；esbuild 入口）。
 * 插件注册：locale 字典注册、运行时实例构建、三槽位注入与注册
 * （conversation.input.right／conversation.composer.dock／shell.overlay；AC-03）。
 * 全部资源在所属效果中登记并随上下文清理（注册即效果，HLD 1.3 第 2 条）。
 * 模块表记录：inject／apply／__dshNote（测试接缝）经 esbuild 打包为
 * client.js 的懒工厂返回值（D-31：产物形态不变，exports["./client"] 不变）。
 */
import {
  META_KEY,
  NOTES_KEY,
  SESSION_KEY_PREFIX,
  SCHEMA_VERSION,
  IMPORTABLE_LEGACY_VERSIONS,
  CAPACITY_LIMIT_BYTES,
  SEARCH_DEBOUNCE_MS,
  AUTO_SAVE_DEBOUNCE_MS,
  PINNED_STRIP_LIMIT,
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
} from './constants.js';
import { DICT_EN, DICT_ZH } from './locale.js';
import { INFO_TOAST_MS, ERROR_TOAST_MS, toastDurationMs } from './config.js';
import { createStorageAdapter, normalizeNote, makeNoteId, estimateBytes } from './storageAdapter.js';
import {
  createNotesStore,
  createPrefsStore,
  normalizePrefs,
  filterSortNotes,
  pinnedNotesOf,
} from './notesStore.js';
import { serializeExport, parseImport, planImport, applyImport } from './importExport.js';
import { createSendBridge } from './sendBridge.js';
import { createUiStore, createToastSource } from './uiStore.js';
import { runtime } from './runtime.js';
import {
  overrideLanguage,
  interpolateTemplate,
  collectFocusables,
  trapTab,
  formatTimestamp,
  exportFileName,
} from './coordination.js';
import { NoteEntryButton, PinnedStrip, NotePanel } from './businessComponents.js';

/** 宿主服务注入（槽位与 locale；HLD 4.5）。 */
export const inject = ['slots', 'locale'];

export function apply(ctx) {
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

/**
 * 测试接缝：暴露纯逻辑工厂与常量，供单元/集成测试注入；
 * 模块表忽略多余键，本对象无副作用（任务书测试接缝要求）。
 */
export const __dshNote = {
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
  runtime,
};
