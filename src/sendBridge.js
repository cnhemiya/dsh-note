/**
 * 分段 5：sendBridge（领域模块层；FR-014，决策 D-04；T-038 拆分）。
 * 面板发送请求 → dock 占用组件同步的 inputActions 引用 → captureInsertion()＋insertText()
 * （L1 主路径，不自动提交）。insertText 返回 false 时重新 captureInsertion 重试一次；再失败报告原因。
 */

/**
 * 创建发送桥接。
 * @returns {object} 桥接：setActions／getActions／send。
 */
export function createSendBridge() {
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