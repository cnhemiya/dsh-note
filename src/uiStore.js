/**
 * 分段 6：uiStore 与 toast（应用壳层；非持久化；T-038 拆分）。
 * uiStore：面板开合、当前会话标识、当前编辑对象；toast：插件自身反馈通道。
 */

/**
 * 创建 UI store：面板开合、当前会话标识、当前编辑对象。
 * 会话切换时当前会话写入方重置编辑对象（会话隔离，C-12）。
 * @returns {object} store：getSnapshot／subscribe／setPanelOpen／
 *   setCurrentSessionId／setActiveNoteId。
 */
export function createUiStore() {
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
export function createToastSource() {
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