/**
 * 分段 1：常量（HLD 4.5；T-038 拆分）。
 * 单一出处：存储键、版本、默认值、范围、槽位 id 与 order。
 * 内联语言字典已移出（T-039／D-32）：locale/*.json 为多语言字符串单一出处，
 * 经 src/locale.js 消费（契约 C-14：全部可见文本经 locale 服务，无硬编码文案）。
 */

/** 元数据键：存 {schemaVersion} 封套（契约 C-09）。 */
export const META_KEY = 'dsh-note:meta';
/** 全局共享池键：单键承载全部便签（v0.3.0 全局化，取代会话分区；契约 C-09／C-17）。 */
export const NOTES_KEY = 'dsh-note:notes';
/** 旧会话分区键前缀：dsh-note:s:<sessionId>（v0.3.0 迁移读取来源；契约 C-09）。 */
export const SESSION_KEY_PREFIX = 'dsh-note:s:';
/** 当前数据版本（契约 C-10）；读取时比对并尽力而为迁移。v0.3.0：2→3（全局化，AC-06）。 */
export const SCHEMA_VERSION = 3;
/** 可导入的历史版本：v1（含 tags，规范化丢弃）、v2（含 sessionId，规范化丢弃）。 */
export const IMPORTABLE_LEGACY_VERSIONS = [1, 2];
/** 容量守卫阈值：分区估算字节（字符串长度×2 计 UTF-16 字节）。 */
export const CAPACITY_LIMIT_BYTES = 4 * 1024 * 1024;
/** 搜索输入防抖毫秒数（FR-009）。 */
export const SEARCH_DEBOUNCE_MS = 300;
/** 编辑自动保存防抖毫秒数（AC-02／D-09；选定值，报告说明）。 */
export const AUTO_SAVE_DEBOUNCE_MS = 500;
/** 置顶快捷条展示上限（暂定值；SRS Q-07 未裁决）。 */
export const PINNED_STRIP_LIMIT = 6;
/** 设置键：浏览器级全局单键（JSON {language, iconSize, panelWidth, panelHeight}）；非会话分区（C-09 经 AC-05／AC-07 扩展）。 */
export const PREFS_KEY = 'dsh-note:prefs';
/** 设置默认值：默认值单一出处（HLD 4.3 prefsStore；FR-016／FR-017／FR-020 默认态）。 */
export const DEFAULT_PREFS = Object.freeze({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
/** 图标大小合法范围（含端点；裁决 9b／FR-017；上限 28→256 经 D-24 修订；非法值回落默认，Q-12／D-21）。 */
export const ICON_SIZE_MIN = 12;
export const ICON_SIZE_MAX = 256;
/** 面板宽度合法范围（含端点；FR-020／D-30）。 */
export const PANEL_WIDTH_MIN = 320;
export const PANEL_WIDTH_MAX = 1280;
/** 面板高度合法范围（含端点；FR-020／D-30；高为 maxHeight 上限，随内容收缩）。 */
export const PANEL_HEIGHT_MIN = 320;
export const PANEL_HEIGHT_MAX = 1280;
/** 语言设置枚举（裁决 3a：三态；auto＝跟随系统，裁决 2a）。 */
export const LANGUAGE_OPTIONS = Object.freeze(['auto', 'zh', 'en']);
/** locale 命名空间：内联字典经客户端 locale 服务注册。 */
export const LOCALE_NS = 'dshNote';
/** 槽位键（契约 C-08；v0.1.3 修订：入口注册于 input.right，见 AC-03／D-17）。 */
export const SLOT_DOCK = 'conversation.composer.dock';
export const SLOT_INPUT_RIGHT = 'conversation.input.right';
export const SLOT_OVERLAY = 'shell.overlay';
/** 自有槽位注册 id（契约 C-08）。 */
export const ID_ENTRY = 'note-entry';
export const ID_STRIP = 'note-pinned-strip';
export const ID_PANEL = 'note-panel';
/** order 为暂定值（input.right 现无其他占用；旧 dock 占用 0、1、10）；安装后实机核验。 */
export const ORDER_ENTRY = 2;
export const ORDER_STRIP = 3;
export const ORDER_PANEL = 20;
