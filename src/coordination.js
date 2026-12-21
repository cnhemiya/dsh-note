/**
 * 分段 6b：运行时容器协调区（T-038 拆分；HLD 5.2 跨组件协调）。
 * 快照订阅、插件级语言解析、提示键映射、面板开合协调、焦点陷阱与
 * 发送至对话主路径。runtime 容器本体见 runtime.js（注册层 apply 填充）。
 */
import * as React from 'react';
import { runtime } from './runtime.js';
import { DICT_EN, DICT_ZH } from './locale.js';

/** 订阅快照 store 并在变化时重渲染（useSyncExternalStore）。 */
export function useStoreSnapshot(store) {
  return React.useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/**
 * 插件级语言覆盖（FR-016／裁决 1c）：返回覆盖语言（'zh'／'en'），
 * null＝跟随系统（委托宿主活动语言）。读取 prefs 快照；store 缺席返回 null。
 * @returns {string|null} 覆盖语言或 null。
 */
export function overrideLanguage() {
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
export function interpolateTemplate(template, params) {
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
export function resolveT(props) {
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
export const IMPORT_TOAST_KEYS = {
  'bad-json': 'panel.importBadJson',
  'no-notes': 'panel.importBadNotes',
  'bad-version': 'panel.importBadVersion',
  'empty': 'panel.importEmptyFile',
};

/** 原因码 → 本地化键。 */
export function storageToastKey(reason) {
  return STORAGE_TOAST_KEYS[reason] || 'panel.storageWriteFailed';
}

/** 摘要文本：内容首个非空行；空内容用本地化占位。 */
export function summarizeNote(note, t) {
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
export function formatTimestamp(timestamp) {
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

/** 导出文件名（v0.3.0：全局池固定 scope，无会话段；SRS Q-10／TBD-12 未裁决）。 */
export function exportFileName() {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '');
  return 'dsh-note-notes-' + stamp + '.json';
}

/** 打开面板并记录触发元素（焦点归还来源）。 */
export function openPanelFrom(element) {
  runtime.triggerElement = element || null;
  runtime.ui.setPanelOpen(true);
}

/** 关闭面板并把焦点归还触发元素（NFR-002）。 */
export function closePanel() {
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
export function collectFocusables(root) {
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
export function trapTab(event, root) {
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
export function sendNoteToConversation(note) {
  const result = runtime.bridge.send(note ? note.content : '');
  if (result.ok) {
    runtime.toast.report('info', 'panel.sendOk');
  } else {
    runtime.toast.report('error', SEND_TOAST_KEYS[result.reason] || 'panel.sendRejected');
  }
}
