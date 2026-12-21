/**
 * 分段 8：业务组件（HLD 4.2 渲染面；T-038 拆分）。
 * NoteEntryButton（工具行入口）、PinnedStrip（置顶快捷条）、NotePanel（浮层管理面板）
 * 及其子件 ListRow／NoteEditor。
 * v0.3.0（AC-06／AC-07／C-17）：全局池渲染、发送目标当前对话、面板尺寸 prefs 驱动。
 */
import * as React from 'react';
import {
  DEFAULT_PREFS,
  PINNED_STRIP_LIMIT,
  SEARCH_DEBOUNCE_MS,
  AUTO_SAVE_DEBOUNCE_MS,
} from './constants.js';
import { runtime } from './runtime.js';
import {
  useStoreSnapshot,
  resolveT,
  summarizeNote,
  formatTimestamp,
  storageToastKey,
  IMPORT_TOAST_KEYS,
  exportFileName,
  openPanelFrom,
  closePanel,
  trapTab,
  sendNoteToConversation,
} from './coordination.js';
import { filterSortNotes, pinnedNotesOf } from './notesStore.js';
import { serializeExport, parseImport, planImport } from './importExport.js';
import {
  PluginStyles,
  Button,
  IconButton,
  TextInput,
  TextArea,
  Switch,
  EmptyState,
  FeedbackToast,
  OptionsView,
  Panel,
  ConfirmDialog,
  NoteBrandIcon,
  PinGlyphIcon,
  SendGlyphIcon,
  CloseGlyphIcon,
  TrashGlyphIcon,
  SettingsGlyphIcon,
} from './components.js';

const h = React.createElement;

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
export function NoteEntryButton(props) {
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
  // 当前会话写入 uiStore 并加载全局池（v0.3.0：load 无会话参数；store 内按 status 去重）。
  React.useEffect(() => {
    if (sessionId) {
      ui.setCurrentSessionId(sessionId);
      runtime.store.load();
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
export function PinnedStrip(props) {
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
export function NotePanel(props) {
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
  // 未保存草稿（防抖窗口内）：{noteId, content}；AC-02／D-09。v0.3.0 去 sessionId（全局池）。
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

  // 面板打开时读取全局共享池（v0.3.0：无会话参数；store 内按 status 去重幂等）。
  // 加载不以会话为门（HLD 4.2：无活动会话时列表仍全局可见；会话切换不重载——全局池不随会话变化）。
  React.useEffect(() => {
    if (panelOpen) store.load();
  }, [panelOpen]);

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

  // 会话切换时清空选择集（选择集为视图层状态；全局池本身不区分会话，C-12 已废止）。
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
  // v0.3.0（AC-06）：未保存草稿不再携带 sessionId（全局池）。
  React.useEffect(() => {
    if (!activeNote) return undefined;
    if (draft === String(activeNote.content || '')) {
      unsavedRef.current = null;
      return undefined;
    }
    unsavedRef.current = { noteId: activeNote.id, content: draft };
    const timer = window.setTimeout(() => {
      flushUnsaved();
    }, AUTO_SAVE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [draft, activeNoteId]);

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

  /** 新建便签（FR-003）：立即持久化空便签并打开编辑区。v0.3.0：全局池无会话守卫。 */
  async function handleNew() {
    const result = await store.createNote('');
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
    return store.updateNote(pending.noteId, { content: pending.content });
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
    await store.deleteNote(noteId);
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
    if (!activeNote) return;
    unsavedRef.current = null; // 手动保存即落盘，清除防抖挂起
    const result = await store.updateNote(activeNote.id, { content: draft });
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

  /** 删除便签（FR-005；轻确认后执行，AC-01／D-08）。v0.3.0：全局池无会话守卫。 */
  async function handleDelete(noteId) {
    const result = await store.deleteNote(noteId);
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

  /** 切换置顶（FR-007）。v0.3.0：全局池无会话守卫。 */
  async function handleTogglePin(noteId) {
    const result = await store.togglePin(noteId);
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
      const text = serializeExport({ notes: exportNotes });
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); // 事件处理内创建，组件外不写 DOM（R-09）
      anchor.href = url;
      anchor.download = exportFileName();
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

  /** 按所选策略执行导入（FR-013）。v0.3.0：全局池无会话守卫。 */
  async function handleApplyImport(strategy) {
    if (!importPreview) return;
    const result = await store.importNotes(importPreview.notes, strategy);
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
    // 加载尚未开始（idle）归入 loading 分支，避免闪空态。
    // 无会话不再设空态分支（T-034 审计修复，HLD 4.2：列表仍全局可见；基线空态分支移除，noSession 字典键随之退役）。
    if (notesState.status === 'idle' || notesState.status === 'loading') {
      return h('div', { className: 'dn-state' }, t('panel.loading'));
    }
    if (notesState.status === 'error') {
      return h('div', { className: 'dn-state dn-state-error' },
        h('span', null, t('panel.errorTitle')),
        h(Button, { label: t('panel.retry'), onClick: () => store.load() }));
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
      // 操作区：新建、导入、导出（FR-003、FR-012、FR-013）；v0.3.0 操作已全局，去 !sessionId 禁用守卫
      h('div', { className: 'dn-panel-toolbar', key: 'card-toolbar' },
        h(Button, { variant: 'primary', label: t('panel.new'), onClick: handleNew }),
        h(Button, {
          label: t('panel.import'),
          onClick: () => {
            if (fileInputRef.current) fileInputRef.current.click();
          },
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

  // 面板卡片尺寸 prefs 驱动（FR-020／D-30）：宽固定、高为上限（随内容收缩、封顶于设定值，maxHeight 非 height），取代固定 CSS。
  const panelCardStyle = {
    width: (Number.isInteger(prefsState.panelWidth) ? prefsState.panelWidth : DEFAULT_PREFS.panelWidth) + 'px',
    maxHeight: (Number.isInteger(prefsState.panelHeight) ? prefsState.panelHeight : DEFAULT_PREFS.panelHeight) + 'px',
  };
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
    cardStyle: panelCardStyle,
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
