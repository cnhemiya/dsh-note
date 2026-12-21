// @vitest-environment jsdom
// 集成测试：组件渲染（真 react＋react-dom/client；jsdom 环境）。
// 覆盖：NoteEntryButton 开合与 aria-expanded、PinnedStrip 空态与条目、
// NotePanel 关闭态空节点（C-16）与打开态、焦点陷阱集成、面板发送全链路。
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  applyPlugin,
  createFakeInputActions,
  createMemoryStorage,
  stubLocalStorage,
  identityTranslate,
} from '../fixtures/clientHarness.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** 挂载组件到独立容器（测试侧追加，不计入插件 R-09 判据）。 */
function mount(Component, props) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  return {
    container,
    async render(nextProps) {
      await act(async () => {
        root.render(React.createElement(Component, nextProps));
      });
    },
    async unmount() {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
}

async function click(element) {
  await act(async () => {
    element.click();
  });
}

/** 等待真实时间流逝（用于防抖窗口外的断言），在 act 内冲刷 React 更新。 */
async function settle(ms) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** 以原生 setter 触发受控 textarea 的 input 事件（React 19 值追踪兼容）。 */
async function typeInto(textarea, value) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    setter.call(textarea, value);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/** 按 aria-label 查找按钮。 */
function findButton(container, selector, ariaLabel) {
  return Array.from(container.querySelectorAll(selector)).find(
    (button) => button.getAttribute('aria-label') === ariaLabel,
  ) || null;
}

/** 在列表行内按 aria-label 查找按钮。 */
function findRowButton(container, ariaLabel) {
  const rows = Array.from(container.querySelectorAll('.dn-row'));
  for (const row of rows) {
    const button = Array.from(row.querySelectorAll('button')).find(
      (candidate) => candidate.getAttribute('aria-label') === ariaLabel,
    );
    if (button) return button;
  }
  return null;
}

/** 按行摘要文本查找列表行。 */
function findRowBySummary(container, summary) {
  return Array.from(container.querySelectorAll('.dn-row')).find(
    (row) => row.querySelector('.dn-row-summary') && row.querySelector('.dn-row-summary').textContent === summary,
  ) || null;
}

describe('组件渲染集成', () => {
  let app;
  let storage;
  let restoreStorage;
  let savedOffsetWidth;
  let savedOffsetHeight;

  beforeEach(() => {
    storage = createMemoryStorage();
    restoreStorage = stubLocalStorage(storage);
    app = applyPlugin({ react: React });
    // jsdom 无布局：offsetWidth/Height 恒 0，collectFocusables 会全量过滤。
    // 以原型访问器模拟可见尺寸，使焦点陷阱可在 jsdom 中验证。
    savedOffsetWidth = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, 'offsetWidth');
    savedOffsetHeight = Object.getOwnPropertyDescriptor(window.HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 100 });
    Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 100 });
  });

  afterEach(() => {
    restoreStorage();
    if (savedOffsetWidth) Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', savedOffsetWidth);
    else delete window.HTMLElement.prototype.offsetWidth;
    if (savedOffsetHeight) Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', savedOffsetHeight);
    else delete window.HTMLElement.prototype.offsetHeight;
  });

  describe('NoteEntryButton（FR-001 修订，AC-03）', () => {
    it('入口渲染：纯图标（无内联文本），aria-expanded 初始为 false', async () => {
      const fake = createFakeInputActions();
      const view = mount(app.components['note-entry'], null);
      const props = { sessionId: 's1', inputActions: fake, t: identityTranslate, useDocumentPortal: null };
      await view.render(props);
      const button = view.container.querySelector('.dn-entry-button');
      expect(button).toBeTruthy();
      expect(button.getAttribute('aria-label')).toBe('entry.label');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.querySelector('svg')).toBeTruthy();
      // 纯图标形态（AC-03）：按钮内无内联可见文本。
      expect(button.textContent.trim()).toBe('');
      await view.unmount();
    });

    it('点击开合：aria-expanded 跟随 uiStore；会话与 inputActions 同步', async () => {
      const fake = createFakeInputActions();
      const view = mount(app.components['note-entry'], null);
      const props = { sessionId: 's1', inputActions: fake, t: identityTranslate, useDocumentPortal: null };
      await view.render(props);
      const button = view.container.querySelector('.dn-entry-button');

      // effect 写入会话并同步 inputActions 引用
      expect(app.runtime.ui.getSnapshot().currentSessionId).toBe('s1');
      expect(app.runtime.bridge.getActions()).toBe(fake);

      await click(button);
      const afterOpen = view.container.querySelector('.dn-entry-button');
      expect(afterOpen.getAttribute('aria-expanded')).toBe('true');
      expect(app.runtime.ui.getSnapshot().panelOpen).toBe(true);

      await click(afterOpen);
      const afterClose = view.container.querySelector('.dn-entry-button');
      expect(afterClose.getAttribute('aria-expanded')).toBe('false');
      expect(app.runtime.ui.getSnapshot().panelOpen).toBe(false);
      await view.unmount();
    });

    it('会话切换写入 uiStore 当前会话（effect 语义；全局池跨对话共享）', async () => {
      const fake = createFakeInputActions();
      const view = mount(app.components['note-entry'], null);
      await view.render({ sessionId: 's1', inputActions: fake, t: identityTranslate, useDocumentPortal: null });
      await act(async () => {
        await app.runtime.store.load();
      });
      expect(app.runtime.store.getSnapshot().status).toBe('ready');
      // 重渲染为新会话：uiStore 切换并重置编辑对象
      await view.render({ sessionId: 's2', inputActions: fake, t: identityTranslate, useDocumentPortal: null });
      expect(app.runtime.ui.getSnapshot().currentSessionId).toBe('s2');
      await view.unmount();
    });
  });

  describe('PinnedStrip（FR-008）', () => {
    it('空置顶态渲染空节点', async () => {
      const view = mount(app.components['note-pinned-strip'], null);
      await view.render({ sessionId: 's1', inputActions: null, t: identityTranslate });
      expect(view.container.innerHTML).toBe('');
      await view.unmount();
    });

    it('置顶条目渲染：摘要＋打开＋发送', async () => {
      let createdId = null;
      await act(async () => {
        const created = await app.runtime.store.createNote('pinned idea');
        createdId = created.note.id;
        await app.runtime.store.togglePin(createdId);
      });
      app.runtime.ui.setCurrentSessionId('s1');

      const fake = createFakeInputActions();
      const view = mount(app.components['note-pinned-strip'], null);
      await view.render({ sessionId: 's1', inputActions: fake, t: identityTranslate });

      const items = view.container.querySelectorAll('.dn-pinned-item');
      expect(items).toHaveLength(1);
      expect(view.container.querySelector('.dn-pinned-text').textContent).toBe('pinned idea');

      // 点击打开：面板开＋编辑对象指向该便签
      await click(view.container.querySelector('.dn-pinned-open'));
      expect(app.runtime.ui.getSnapshot().panelOpen).toBe(true);
      expect(app.runtime.ui.getSnapshot().activeNoteId).toBe(createdId);

      // 点击发送：内容经 sendBridge 进入假输入区
      await click(view.container.querySelector('.dn-pinned-send'));
      const insert = fake.calls.find((c) => c.method === 'insertText');
      expect(insert).toBeTruthy();
      expect(insert.text).toBe('pinned idea');
      expect(app.runtime.toast.getSnapshot().notice.key).toBe('panel.sendOk');
      await view.unmount();
    });

    it('跨对话：会话 A 置顶的便签在会话 B 快捷条可见（FR-019；T-032 验收）', async () => {
      await act(async () => {
        const created = await app.runtime.store.createNote('pinned under s1');
        await app.runtime.store.togglePin(created.note.id);
      });
      app.runtime.ui.setCurrentSessionId('s1');

      const view = mount(app.components['note-pinned-strip'], null);
      // 以会话 B 渲染：快捷条不再按当前会话过滤，s1 的置顶仍可见。
      await view.render({ sessionId: 's2', inputActions: null, t: identityTranslate });
      const items = view.container.querySelectorAll('.dn-pinned-item');
      expect(items).toHaveLength(1);
      expect(view.container.querySelector('.dn-pinned-text').textContent).toBe('pinned under s1');
      await view.unmount();
    });
  });

  describe('NotePanel（FR-002）', () => {
    it('关闭态渲染空节点（C-16）', async () => {
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      expect(view.container.innerHTML).toBe('');
      await view.unmount();
    });

    it('打开态 ready：dialog 语义＋列表行', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      await act(async () => {
        await app.runtime.store.createNote('panel note');
      });
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      const dialog = view.container.querySelector('[role="dialog"]');
      expect(dialog).toBeTruthy();
      expect(dialog.getAttribute('aria-modal')).toBe('true');
      expect(dialog.getAttribute('aria-label')).toBe('panel.title');
      const row = view.container.querySelector('.dn-row');
      expect(row).toBeTruthy();
      expect(view.container.querySelector('.dn-row-summary').textContent).toBe('panel note');
      // 根节点声明指针事件（C-16：overlay 层 click-through 应对）
      const rootEl = view.container.querySelector('.dn-panel-root');
      expect(rootEl).toBeTruthy();
      await view.unmount();
    });

    it('跨对话：面板列表跨会话一致（会话 A 建、会话 B 见；FR-018；T-032 验收）', async () => {
      await act(async () => {
        await app.runtime.store.createNote('from conversation A');
        await app.runtime.store.load();
      });
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s2'); // 当前为会话 B
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      // 列表跨全局池：会话 A 所建便签在会话 B 面板可见。
      const summaries = Array.from(view.container.querySelectorAll('.dn-row-summary')).map((el) => el.textContent);
      expect(summaries).toContain('from conversation A');
      await view.unmount();
    });

    it('打开态空列表：空态引导含新建按钮', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      await act(async () => {
        await app.runtime.store.load();
      });
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      expect(view.container.textContent).toContain('panel.emptyTitle');
      const newButton = Array.from(view.container.querySelectorAll('.dn-button')).find(
        (b) => b.getAttribute('aria-label') === 'panel.new',
      );
      expect(newButton).toBeTruthy();
      await view.unmount();
    });

    it('无会话：列表仍全局可见（FR-018；HLD 4.2；T-034 审计修复——基线空态分支退役）', async () => {
      await act(async () => {
        await app.runtime.store.createNote('sessionless note');
        await app.runtime.store.load();
      });
      app.runtime.ui.setPanelOpen(true); // currentSessionId 保持 null
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      // 基线无会话空态已退役：无会话时全局池列表仍可见。
      expect(view.container.textContent).not.toContain('panel.noSessionTitle');
      expect(view.container.querySelector('.dn-row-summary').textContent).toBe('sessionless note');
      await view.unmount();
    });

    it('会话存在但未加载（idle）：归入 loading 分支', async () => {
      // 冻结 store.load，使快照停留在 idle＋会话存在（防御分支的分支级验证）。
      const originalLoad = app.runtime.store.load;
      app.runtime.store.load = async () => {};
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      expect(view.container.textContent).toContain('panel.loading');
      expect(view.container.textContent).not.toContain('panel.emptyTitle');
      app.runtime.store.load = originalLoad;
      await view.unmount();
    });
  });

  describe('焦点陷阱集成（NFR-002）', () => {
    it('打开后焦点在根节点；Shift+Tab 拦截环回末位，不逃逸', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      await act(async () => {
        await app.runtime.store.createNote('focus note');
      });
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });

      const rootEl = view.container.querySelector('.dn-panel-root');
      expect(rootEl).toBeTruthy();
      // 打开 effect 已将焦点置入面板根节点
      expect(document.activeElement).toBe(rootEl);

      const cardEl = view.container.querySelector('.dn-panel-card');
      const focusables = Array.from(
        cardEl.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => node.offsetWidth > 0 || node.offsetHeight > 0 || node === document.activeElement);
      expect(focusables.length).toBeGreaterThan(0);
      const last = focusables[focusables.length - 1];

      await act(async () => {
        rootEl.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
        );
      });
      expect(document.activeElement).toBe(last);
      expect(document.activeElement).not.toBe(rootEl);

      // 再按 Tab：从末位环回首位
      await act(async () => {
        last.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false, bubbles: true, cancelable: true }),
        );
      });
      expect(document.activeElement).toBe(focusables[0]);
      await view.unmount();
    });
  });

  describe('面板发送全链路（FR-014 L1）', () => {
    it('dock 同步 inputActions→面板行发送→insertText 携带内容并反馈', async () => {
      const fake = createFakeInputActions();
      // 0) 预置带内容的便签（新建路径的内容为空，走 empty 分支；此处验证主路径）
      await act(async () => {
        await app.runtime.store.createNote('chain send content');
      });
      // 1) 入口渲染并同步引用
      const entryView = mount(app.components['note-entry'], null);
      await entryView.render({ sessionId: 's1', inputActions: fake, t: identityTranslate, useDocumentPortal: null });
      expect(app.runtime.bridge.getActions()).toBe(fake);

      // 2) 经入口打开面板
      await click(entryView.container.querySelector('.dn-entry-button'));
      expect(app.runtime.ui.getSnapshot().panelOpen).toBe(true);

      // 3) 面板渲染列表行并点击行发送按钮
      const panelView = mount(app.components['note-panel'], null);
      await panelView.render({ t: identityTranslate });
      const rowButtons = Array.from(panelView.container.querySelectorAll('.dn-row button'));
      const sendButton = rowButtons.find((b) => b.getAttribute('aria-label') === 'panel.rowSend');
      expect(sendButton).toBeTruthy();
      await click(sendButton);

      // 4) 断言：insertText 携带便签内容；成功反馈
      const insert = fake.calls.find((c) => c.method === 'insertText');
      expect(insert).toBeTruthy();
      expect(insert.text).toBe('chain send content');
      expect(app.runtime.toast.getSnapshot().notice.key).toBe('panel.sendOk');
      await panelView.unmount();
      await entryView.unmount();
    });

    it('新建便签后编辑区获得焦点标记被消费（FR-003）', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      const newButton = Array.from(view.container.querySelectorAll('.dn-button')).find(
        (b) => b.getAttribute('aria-label') === 'panel.new',
      );
      expect(newButton).toBeTruthy();
      await click(newButton);
      await act(async () => {}); // 冲刷 createNote 与编辑区挂载
      expect(app.runtime.ui.getSnapshot().activeNoteId).toBeTruthy();
      expect(app.runtime.editorFocusRequest).toBe(false); // 编辑区挂载时消费
      await view.unmount();
    });

    it('发送失败：提示条报告拒绝原因', async () => {
      const fake = createFakeInputActions({ falseCount: 2 });
      app.runtime.bridge.setActions(fake);
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      await act(async () => {
        await app.runtime.store.createNote('doomed send');
      });
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      const rowButtons = Array.from(view.container.querySelectorAll('.dn-row button'));
      const sendButton = rowButtons.find((b) => b.getAttribute('aria-label') === 'panel.rowSend');
      expect(sendButton).toBeTruthy();
      await click(sendButton);
      expect(app.runtime.toast.getSnapshot().notice.key).toBe('panel.sendRejected');
      expect(app.runtime.toast.getSnapshot().notice.level).toBe('error');
      await view.unmount();
    });
  });

  describe('自动保存（AC-02／D-09）', () => {
    /** 打开面板并渲染（调用方先行预置 store 状态）。 */
    async function openPanel() {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      return view;
    }

    it('防抖窗口内显示未保存指示，窗口后自动落盘', async () => {
      await act(async () => {
        await app.runtime.store.createNote('original');
      });
      const view = await openPanel();
      await click(view.container.querySelector('.dn-row-main'));
      const textarea = view.container.querySelector('.dn-textarea');
      expect(textarea).toBeTruthy();
      await typeInto(textarea, 'auto-saved content');
      // 防抖窗口内：保存钮显示未保存指示（圆点＋aria 文本区分）
      const dirtyButton = findButton(view.container, '.dn-button', 'panel.saveUnsaved');
      expect(dirtyButton).toBeTruthy();
      expect(dirtyButton.querySelector('.dn-unsaved-dot')).toBeTruthy();
      // 等待防抖窗口之外
      await settle(app.seam.AUTO_SAVE_DEBOUNCE_MS + 100);
      // 已落盘 store 与存储
      expect(app.runtime.store.getSnapshot().notes[0].content).toBe('auto-saved content');
      expect(JSON.parse(storage.raw.get('dsh-note:notes')).notes[0].content).toBe('auto-saved content');
      // 指示消失
      const cleanButton = findButton(view.container, '.dn-button', 'panel.save');
      expect(cleanButton).toBeTruthy();
      expect(cleanButton.querySelector('.dn-unsaved-dot')).toBeNull();
      await view.unmount();
    });

    it('切换便签时落盘上一草稿（UX-003）', async () => {
      let noteA = null;
      await act(async () => {
        noteA = (await app.runtime.store.createNote('note A')).note.id;
        await app.runtime.store.createNote('note B');
      });
      const view = await openPanel();
      // 打开 A 编辑区并改草稿
      await click(findRowBySummary(view.container, 'note A').querySelector('.dn-row-main'));
      await typeInto(view.container.querySelector('.dn-textarea'), 'A edited');
      // 切换到 B：A 草稿落盘，编辑区同步为 B
      await click(findRowBySummary(view.container, 'note B').querySelector('.dn-row-main'));
      expect(app.runtime.store.getSnapshot().notes.find((n) => n.id === noteA).content).toBe('A edited');
      expect(JSON.parse(storage.raw.get('dsh-note:notes')).notes.find((n) => n.id === noteA).content).toBe('A edited');
      expect(view.container.querySelector('.dn-textarea').value).toBe('note B');
      await view.unmount();
    });

    it('编辑区发送所见即所得：改草稿后发送新内容（UX-001）', async () => {
      const fake = createFakeInputActions();
      app.runtime.bridge.setActions(fake);
      await act(async () => {
        await app.runtime.store.createNote('original');
      });
      const view = await openPanel();
      await click(view.container.querySelector('.dn-row-main'));
      await typeInto(view.container.querySelector('.dn-textarea'), 'edited draft');
      // 防抖窗口内点击编辑区发送
      const editorSend = findButton(view.container, '.dn-editor button', 'panel.rowSend');
      expect(editorSend).toBeTruthy();
      await click(editorSend);
      const insert = fake.calls.find((c) => c.method === 'insertText');
      expect(insert).toBeTruthy();
      expect(insert.text).toBe('edited draft'); // 非旧内容 original
      expect(app.runtime.toast.getSnapshot().notice.key).toBe('panel.sendOk');
      // 草稿同时已落盘（flush）
      expect(app.runtime.store.getSnapshot().notes[0].content).toBe('edited draft');
      await view.unmount();
    });
  });

  describe('删除轻确认（AC-01／D-08）', () => {
    async function seedAndOpenPanel() {
      await act(async () => {
        await app.runtime.store.createNote('doomed');
      });
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      return view;
    }

    it('取消保留、确认删除并持久化（含焦点归还）', async () => {
      const view = await seedAndOpenPanel();
      // 取消路径
      const deleteButton = findRowButton(view.container, 'panel.rowDelete');
      expect(deleteButton).toBeTruthy();
      await click(deleteButton);
      const dialog = view.container.querySelector('[role="alertdialog"]');
      expect(dialog).toBeTruthy();
      expect(dialog.querySelector('.dn-confirm-title').textContent).toBe('panel.confirmDeleteTitle');
      const cancelButton = findButton(dialog, 'button', 'panel.confirmDeleteCancel');
      expect(cancelButton).toBeTruthy();
      // 打开即焦点入框：默认落在取消按钮
      expect(document.activeElement).toBe(cancelButton);
      await click(cancelButton);
      expect(view.container.querySelector('[role="alertdialog"]')).toBeNull();
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(1);
      // 焦点归还至删除触发元素
      expect(document.activeElement).toBeTruthy();
      expect(document.activeElement.getAttribute('aria-label')).toBe('panel.rowDelete');
      // 确认路径
      await click(findRowButton(view.container, 'panel.rowDelete'));
      const dialog2 = view.container.querySelector('[role="alertdialog"]');
      expect(dialog2).toBeTruthy();
      const confirmButton = findButton(dialog2, 'button', 'panel.confirmDeleteConfirm');
      expect(confirmButton).toBeTruthy();
      await click(confirmButton);
      expect(view.container.querySelector('[role="alertdialog"]')).toBeNull();
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(0);
      expect(JSON.parse(storage.raw.get('dsh-note:notes')).notes).toHaveLength(0);
      expect(app.runtime.toast.getSnapshot().notice.key).toBe('panel.deleted');
      await view.unmount();
    });

    it('Escape 取消确认', async () => {
      await act(async () => {
        await app.runtime.store.createNote('esc me');
      });
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      await click(findRowButton(view.container, 'panel.rowDelete'));
      const confirmRoot = view.container.querySelector('.dn-confirm-root');
      expect(confirmRoot).toBeTruthy();
      await act(async () => {
        confirmRoot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(view.container.querySelector('[role="alertdialog"]')).toBeNull();
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(1);
      expect(document.activeElement.getAttribute('aria-label')).toBe('panel.rowDelete');
      await view.unmount();
    });

    it('编辑区删除钮同样经确认对话框', async () => {
      const view = await seedAndOpenPanel();
      await click(view.container.querySelector('.dn-row-main')); // 打开编辑区
      const editorDelete = findButton(view.container, '.dn-editor button', 'panel.delete');
      expect(editorDelete).toBeTruthy();
      await click(editorDelete);
      expect(view.container.querySelector('[role="alertdialog"]')).toBeTruthy();
      const confirmButton = findButton(view.container, '[role="alertdialog"] button', 'panel.confirmDeleteConfirm');
      await click(confirmButton);
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(0);
      expect(app.runtime.ui.getSnapshot().activeNoteId).toBeNull(); // 删除后活动对象清除
      await view.unmount();
    });
  });

  describe('空便签弃用清理（UX-004）', () => {
    it('收起编辑区弃用空便签', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      await click(findButton(view.container, '.dn-button', 'panel.new'));
      await settle(10);
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(1); // 空便签已建
      await click(findButton(view.container, '.dn-icon-button', 'panel.closeEditor'));
      await settle(10); // 冲刷弃用清理
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(0);
      expect(JSON.parse(storage.raw.get('dsh-note:notes')).notes).toHaveLength(0);
      expect(app.runtime.ui.getSnapshot().activeNoteId).toBeNull();
      await view.unmount();
    });

    it('关闭面板弃用空便签', async () => {
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      await click(findButton(view.container, '.dn-button', 'panel.new'));
      await settle(10);
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(1);
      // 关闭面板（遮罩）
      await click(view.container.querySelector('.dn-panel-mask'));
      await settle(10);
      expect(app.runtime.store.getSnapshot().notes).toHaveLength(0);
      expect(JSON.parse(storage.raw.get('dsh-note:notes')).notes).toHaveLength(0);
      await view.unmount();
    });
  });

  describe('导入预览冲突明细（UX-006）', () => {
    it('预览渲染冲突明细摘要', async () => {
      await act(async () => {
        await app.runtime.store.createNote('existing');
      });
      app.runtime.ui.setPanelOpen(true);
      app.runtime.ui.setCurrentSessionId('s1');
      const view = mount(app.components['note-panel'], null);
      await view.render({ t: identityTranslate });
      const fileInput = view.container.querySelector('input[type="file"]');
      expect(fileInput).toBeTruthy();
      // 构造导入文件：同 id 异版本冲突 1 条＋新条 1 条
      const existingId = app.runtime.store.getSnapshot().notes[0].id;
      const exportText = JSON.stringify({
        schemaVersion: 1,
        sessionId: 'other',
        exportedAt: Date.now(),
        notes: [
          { id: existingId, sessionId: 'other', content: 'conflicting import', pinned: false, createdAt: 1, updatedAt: 999 },
          { id: 'brand-new', sessionId: 'other', content: 'fresh import', pinned: false, createdAt: 1, updatedAt: 5 },
        ],
      });
      const file = new File([exportText], 'import.json', { type: 'application/json' });
      await act(async () => {
        Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await settle(50); // FileReader 异步读取
      const preview = view.container.querySelector('.dn-import-preview');
      expect(preview).toBeTruthy();
      expect(preview.textContent).toContain('panel.importPreview');
      const conflicts = preview.querySelector('.dn-import-conflicts');
      expect(conflicts).toBeTruthy();
      const items = Array.from(conflicts.querySelectorAll('li')).map((li) => li.textContent);
      expect(items).toEqual(['conflicting import']); // 冲突便签摘要，非仅数量
      await view.unmount();
    });
  });
});
