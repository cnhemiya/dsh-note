/**
 * 分段 7：公共组件（自绘，类名前缀 dn-；HLD 4.4；T-038 拆分）。
 * 参照宿主 primitives 的交互模式复制并改名，不 require 宿主 Client 包（R-07）。
 * 颜色仅引用 --dsw-alias-* 主题令牌（R-08）；组件外不写 DOM（R-09）。
 */
import * as React from 'react';
import {
  DEFAULT_PREFS,
  ICON_SIZE_MIN,
  ICON_SIZE_MAX,
  PANEL_WIDTH_MIN,
  PANEL_WIDTH_MAX,
  PANEL_HEIGHT_MIN,
  PANEL_HEIGHT_MAX,
} from './constants.js';
import { useStoreSnapshot, trapTab } from './coordination.js';
import { toastDurationMs } from './config.js';

const h = React.createElement;

/**
 * 插件样式：以组件内 style 元素渲染，卸载即移除（HLD 3 样式方案）。
 * 颜色仅引用 --dsw-alias-* 主题令牌（R-08）。
 */
export const PLUGIN_CSS = [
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
  '.dn-panel-card{position:absolute;right:16px;bottom:16px;',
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
export function PluginStyles() {
  return h('style', null, PLUGIN_CSS);
}

/**
 * 通用按钮：点击与键盘激活（原生 button 具备 Enter/Space），aria-label 经 locale。
 * @param {object} props - {label, onClick, variant, disabled, title, children, ref}。
 */
export function Button(props) {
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
export function IconButton(props) {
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
export function TextInput(props) {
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
export function TextArea(props) {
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
export function Switch(props) {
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
export function Tooltip(props) {
  const spec = props || {};
  return h('span', { className: 'dn-tooltip-wrap' },
    spec.children,
    h('span', { className: 'dn-tooltip', role: 'tooltip' }, spec.text));
}

/**
 * 空态引导：标题、正文与可选动作（FR-006、FR-009 空结果引导）。
 * @param {object} props - {title, body, action}。
 */
export function EmptyState(props) {
  const spec = props || {};
  return h('div', { className: 'dn-empty' },
    h('div', { className: 'dn-empty-title' }, spec.title),
    h('div', { className: 'dn-empty-body' }, spec.body),
    spec.action != null ? spec.action : null);
}

/**
 * 反馈提示条：成功与失败反馈，自动消失并可手动关闭（NFR-005）。
 * 自动消失时长按通知级别区分（T-040／D-33／AC-08）：成功／info 类 2 秒、
 * 错误类 4 秒——时长参数单一出处 config.js。
 * variant 'panel' 为面板内嵌；'fixed' 为视口固定（经宿主 portal 挂载）。
 * @param {object} props - {toast, t, variant}。
 */
export function FeedbackToast(props) {
  const spec = props || {};
  const state = useStoreSnapshot(spec.toast);
  const notice = state.notice;
  // 自动消失：提示序号变化时重置计时器；卸载即清理。
  // 时长按级别解析（config.js）：info 类 2 秒、error 类 4 秒（AC-08）。
  const seq = notice ? notice.seq : 0;
  const level = notice ? notice.level : 'info';
  React.useEffect(() => {
    if (seq === 0) return undefined;
    const timer = window.setTimeout(() => {
      spec.toast.dismiss();
    }, toastDurationMs(level));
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
 * 选项视图（FR-015～FR-020；HLD 4.4）：语言三态、图标大小、面板宽／高与恢复默认。
 * 设置提交即生效（D-09 自动保存语义的延伸）；非法值回落并内联提示（Q-12／D-21；FR-020／D-30）。
 * 语言选项标签以所代表语言书写（DSH locale 服务内建标签同体例）。
 * @param {object} props - {t, prefs, onSet, onRestore}。
 */
export function OptionsView(props) {
  const spec = props || {};
  const t = spec.t;
  const prefs = spec.prefs && typeof spec.prefs === 'object' ? spec.prefs : DEFAULT_PREFS;
  const [sizeHint, setSizeHint] = React.useState(null);
  const [panelHint, setPanelHint] = React.useState(null);
  const language = typeof prefs.language === 'string' ? prefs.language : DEFAULT_PREFS.language;
  const iconSize = typeof prefs.iconSize === 'number' ? prefs.iconSize : DEFAULT_PREFS.iconSize;
  const panelWidth = typeof prefs.panelWidth === 'number' ? prefs.panelWidth : DEFAULT_PREFS.panelWidth;
  const panelHeight = typeof prefs.panelHeight === 'number' ? prefs.panelHeight : DEFAULT_PREFS.panelHeight;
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
          setPanelHint(null);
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
            setPanelHint(null);
            spec.onRestore();
          },
        })),
      sizeHint != null
        ? h('span', { className: 'dn-options-hint', role: 'status' }, sizeHint)
        : null),
    // 面板大小组（FR-020；D-30 取值）：宽／高数字输入（与图标大小同款式，D-25 标签与控件同行）；
    // 非法值回落默认并内联提示；高取代 72vh 上限（固定像素）。
    h('div', { className: 'dn-options-group' },
      h('div', { className: 'dn-options-row' },
        h('span', { className: 'dn-options-label' }, t('options.panelWidth')),
        h(NumberInputField, {
          value: panelWidth,
          min: PANEL_WIDTH_MIN,
          max: PANEL_WIDTH_MAX,
          label: t('options.panelWidth'),
          onCommit: (value) => {
            setPanelHint(null);
            spec.onSet({ panelWidth: value });
          },
          onInvalid: () => {
            setPanelHint(t('options.panelSizeInvalid', { size: DEFAULT_PREFS.panelWidth }));
          },
        }),
        h('span', { className: 'dn-options-hint-unit' },
          t('options.panelSizeHint', { min: PANEL_WIDTH_MIN, max: PANEL_WIDTH_MAX }))),
      h('div', { className: 'dn-options-row' },
        h('span', { className: 'dn-options-label' }, t('options.panelHeight')),
        h(NumberInputField, {
          value: panelHeight,
          min: PANEL_HEIGHT_MIN,
          max: PANEL_HEIGHT_MAX,
          label: t('options.panelHeight'),
          onCommit: (value) => {
            setPanelHint(null);
            spec.onSet({ panelHeight: value });
          },
          onInvalid: () => {
            setPanelHint(t('options.panelSizeInvalid', { size: DEFAULT_PREFS.panelHeight }));
          },
        }),
        h('span', { className: 'dn-options-hint-unit' },
          t('options.panelSizeHint', { min: PANEL_HEIGHT_MIN, max: PANEL_HEIGHT_MAX }))),
      panelHint != null
        ? h('span', { className: 'dn-options-hint', role: 'status' }, panelHint)
        : null));
}

/**
 * 浮层面板壳：遮罩、dialog 语义、焦点陷阱容器（宿主 Modal 惯例改 dn- 前缀）。
 * 关闭态渲染空节点（契约 C-16）；根节点声明 pointer-events（C-16）。
 * overlay 槽为卡之上的根级叠加层（轻确认对话框等；AC-01）。
 * headerActions 为 header 右侧、关闭钮左侧的附加动作区（选项区入口，v0.2.0）。
 * @param {object} props - {open, onClose, title, closeLabel, headerActions, children, overlay, rootRef, cardRef, cardStyle, onKeyDown}。
 */
export function Panel(props) {
  const spec = props || {};
  if (spec.open !== true) return null;
  return h('div', { className: 'dn-panel-root', ref: spec.rootRef, tabIndex: -1, onKeyDown: spec.onKeyDown },
    h(PluginStyles),
    h('div', { className: 'dn-panel-mask', 'aria-hidden': 'true', onClick: spec.onClose }),
    h('section', {
      ref: spec.cardRef,
      className: 'dn-panel-card',
      style: spec.cardStyle,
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
export function ConfirmDialog(props) {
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
export function NoteBrandIcon(props) {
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
export function PinGlyphIcon(props) {
  const size = (props && props.size) || 13;
  return h('svg', {
    viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
    style: { display: 'block', flex: 'none' },
  },
    h('path', { d: 'M8 1.5v5.5M5.5 7h5l-1 4.5h-3zM8 11.5V14.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }));
}

/** 发送字形。 */
export function SendGlyphIcon(props) {
  const size = (props && props.size) || 13;
  return h('svg', {
    viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
    style: { display: 'block', flex: 'none' },
  },
    h('path', { d: 'M2 8l12-5.5-4.5 11.5-2.5-4.2z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }));
}

/** 关闭字形。 */
export function CloseGlyphIcon(props) {
  const size = (props && props.size) || 13;
  return h('svg', {
    viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
    style: { display: 'block', flex: 'none' },
  },
    h('path', { d: 'M4 4l8 8M12 4l-8 8', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
}

/** 删除字形。 */
export function TrashGlyphIcon(props) {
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
export function SettingsGlyphIcon(props) {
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
