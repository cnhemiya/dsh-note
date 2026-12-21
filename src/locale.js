/**
 * 多语言字符串（T-039／D-32）：locale/en.json 与 locale/zh.json 为单一出处。
 * 经 esbuild JSON 导入消费（构建时内联——模块表脚本无运行时文件路径）；
 * 剔除 meta（宿主侧展示文本，dsh-app-boot readPluginMeta 消费，不入 UI 字典）
 * 后导出 DICT_EN／DICT_ZH，供注册层（index.js）与语言覆盖解析（coordination.js）。
 * 双写镜像就此消解：改文案只改 locale/*.json，随后 npm run build 重建发布。
 * 键集守卫：tests/unit/prefsStore.test.js「字典与 locale JSON 键集一致（剔除 meta）」。
 */
import dictEn from '../locale/en.json';
import dictZh from '../locale/zh.json';

/** 剔除 meta：宿主侧展示文本（title／description／detail）非 UI 文案。 */
const { meta: _metaEn, ...enUi } = dictEn;
const { meta: _metaZh, ...zhUi } = dictZh;

/** 英语字典（UI 键；单一出处 locale/en.json，剔除 meta）。 */
export const DICT_EN = enUi;

/** 中文字典（UI 键；单一出处 locale/zh.json，剔除 meta）。 */
export const DICT_ZH = zhUi;