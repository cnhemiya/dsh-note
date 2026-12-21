/**
 * 配置（T-040／D-33）：用户体验可调参数——与 constants.js 的协议常量分立
 * （存储键、版本、范围等不因 UX 裁决变动者留 constants.js）。
 * 单一出处：以后调整 UX 参数只改本文件并 npm run build 重建发布。
 * 当前持提示条自动消失时长；后续可调项续入本文件。
 */

/**
 * 成功／info 类提示条时长（毫秒）。
 * T-040 裁决：2000（原统一 4000，删除／保存等成功反馈保留过长）。
 */
export const INFO_TOAST_MS = 2000;

/**
 * 错误类提示条时长（毫秒）：保持 4000，保障失败原因阅读时间。
 */
export const ERROR_TOAST_MS = 4000;

/**
 * 按通知级别解析提示条时长（FeedbackToast 自动消失用；AC-08）。
 * toast.report 已将级别规范化为 'info'／'error'；未知级别回落 info 类。
 * @param {string} level - 通知级别（'info'／'error'）。
 * @returns {number} 时长（毫秒）。
 */
export function toastDurationMs(level) {
  return level === 'error' ? ERROR_TOAST_MS : INFO_TOAST_MS;
}