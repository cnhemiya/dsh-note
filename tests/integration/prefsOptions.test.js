// @vitest-environment jsdom
// 集成测试：v0.2.0 选项区（FR-015～FR-017；AC-05／D-20／D-21）。
// 覆盖：入口图标尺寸随设置、语言覆盖三态与跟随系统回归、选项视图开合与
// Escape 返回、三态控件即提交与浏览器级全局持久化、数字输入合法提交与
// 非法回落内联提示、恢复默认。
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
function mount(Component) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  return {
    container,
    async render(props) {
      await act(async () => {
        root.render(React.createElement(Component, props));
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

/** 以原生 setter 触发受控 input 的 input 事件（React 19 值追踪兼容）。 */
async function typeInto(input, value) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/** 以原生 setter 触发受控 select 的 change 事件（React 19 值追踪兼容；D-24 下拉）。 */
async function selectOption(select, value) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
    setter.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

/** 按 aria-label 查找元素。 */
function findByAria(container, selector, ariaLabel) {
  return Array.from(container.querySelectorAll(selector)).find(
    (node) => node.getAttribute('aria-label') === ariaLabel,
  ) || null;
}

/**
 * 查找 header 选项入口按钮：面板 header 内唯一带 aria-pressed 的按钮
 * （设置钮恒有 pressed；关闭钮无）。标签随语言覆盖变化，故结构化查找。
 */
function findSettingsButton(container) {
  return container.querySelector('.dn-panel-header button[aria-pressed]');
}

describe('选项区集成（v0.2.0，AC-05）', () => {
  let app;
  let storage;
  let restoreStorage;

  beforeEach(() => {
    storage = createMemoryStorage();
    restoreStorage = stubLocalStorage(storage);
    app = applyPlugin({ react: React });
  });

  afterEach(() => {
    restoreStorage();
  });

  /** 打开面板并进入选项视图；返回面板容器与设置按钮。 */
  async function openOptions() {
    const view = mount(app.components['note-panel']);
    await view.render({ t: identityTranslate });
    await act(async () => {
      app.runtime.ui.setPanelOpen(true);
    });
    const settingsButton = findSettingsButton(view.container);
    expect(settingsButton, 'header 设置按钮存在').toBeTruthy();
    await click(settingsButton);
    return { view, settingsButton };
  }

  it('入口图标尺寸：默认 20px，随设置即生效', async () => {
    const view = mount(app.components['note-entry']);
    await view.render({
      sessionId: 's1',
      inputActions: createFakeInputActions(),
      t: identityTranslate,
      useDocumentPortal: null,
    });
    expect(view.container.querySelector('.dn-entry-button svg').getAttribute('width')).toBe('20');
    await act(async () => {
      await app.runtime.prefs.set({ iconSize: 28 });
    });
    expect(view.container.querySelector('.dn-entry-button svg').getAttribute('width')).toBe('28');
    await act(async () => {
      await app.runtime.prefs.set({ iconSize: 12 });
    });
    expect(view.container.querySelector('.dn-entry-button svg').getAttribute('width')).toBe('12');
    await view.unmount();
  });

  it('语言覆盖：三态切换即生效，跟随系统回归宿主 t 席', async () => {
    const view = mount(app.components['note-entry']);
    await view.render({
      sessionId: 's1',
      inputActions: createFakeInputActions(),
      t: identityTranslate, // 宿主 t 席（identity）：auto 态应委托它
      useDocumentPortal: null,
    });
    const entry = () => view.container.querySelector('.dn-entry-button');
    // 跟随系统（默认）：委托宿主 t 席（identity 回显键名）。
    expect(entry().getAttribute('aria-label')).toBe('entry.label');
    // 中文覆盖：插件内联字典。
    await act(async () => {
      await app.runtime.prefs.set({ language: 'zh' });
    });
    expect(entry().getAttribute('aria-label')).toBe('便签');
    // 英文覆盖。
    await act(async () => {
      await app.runtime.prefs.set({ language: 'en' });
    });
    expect(entry().getAttribute('aria-label')).toBe('Notes');
    // 回归跟随系统：仍委托宿主 t 席。
    await act(async () => {
      await app.runtime.prefs.set({ language: 'auto' });
    });
    expect(entry().getAttribute('aria-label')).toBe('entry.label');
    await view.unmount();
  });

  it('选项视图：设置按钮切换开合，Escape 先返回列表再关面板', async () => {
    const { view } = await openOptions();
    expect(view.container.querySelector('.dn-options')).toBeTruthy();
    // 语言设置为下拉列表（D-24 修订）：单一 select，含三态选项。
    const select = view.container.querySelector('.dn-options select');
    expect(select).toBeTruthy();
    expect(select.querySelectorAll('option')).toHaveLength(3);
    expect(select.value).toBe('auto');
    // 列表视图面被替换：工具栏不渲染。
    expect(view.container.querySelector('.dn-panel-toolbar')).toBeNull();
    // Escape：选项视图开启态先返回列表。
    await act(async () => {
      view.container.querySelector('.dn-panel-root')
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(view.container.querySelector('.dn-options')).toBeNull();
    expect(view.container.querySelector('.dn-panel-toolbar')).toBeTruthy();
    // 再 Escape：关闭面板。
    await act(async () => {
      view.container.querySelector('.dn-panel-root')
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(app.runtime.ui.getSnapshot().panelOpen).toBe(false);
    // 重开面板：选项视图重置为关闭（关闭时重置语义）。
    await act(async () => {
      app.runtime.ui.setPanelOpen(true);
    });
    expect(view.container.querySelector('.dn-options')).toBeNull();
    await view.unmount();
  });

  it('语言下拉（D-24 修订）：选择即提交并经设置键持久化（浏览器级全局）', async () => {
    const { view } = await openOptions();
    const select = view.container.querySelector('.dn-options select');
    await selectOption(select, 'en');
    expect(app.runtime.prefs.getSnapshot().language).toBe('en');
    // 持久化于浏览器级全局键（非会话分区）。
    const stored = JSON.parse(storage.raw.get('dsh-note:prefs'));
    expect(stored).toEqual({ language: 'en', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    // en 覆盖生效后下拉选项即时以英文字典渲染（选项标签自名）。
    const options = Array.from(select.querySelectorAll('option'));
    expect(options[2].textContent).toBe('English');
    // 重开选项视图：选中态来自设置。
    await click(findSettingsButton(view.container));
    await click(findSettingsButton(view.container));
    const reopened = view.container.querySelector('.dn-options select');
    expect(reopened.value).toBe('en');
    await view.unmount();
  });

  it('数字输入：合法值提交生效，非法值回落默认并内联提示（Q-12／D-21；上限 256 经 D-24）', async () => {
    const { view } = await openOptions();
    const input = view.container.querySelector('.dn-options-size-input');
    expect(input.value).toBe('20');
    // 合法提交：24 生效并持久化。
    await typeInto(input, '24');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(24);
    expect(JSON.parse(storage.raw.get('dsh-note:prefs')).iconSize).toBe(24);
    expect(view.container.querySelector('.dn-options-hint')).toBeNull();
    // 边界值 256 合法（D-24 上限）。
    await typeInto(input, '256');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(256);
    // 边界值 12 合法（下限）。
    await typeInto(input, '12');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(12);
    // 非法值 11（低于下限）：不提交，内联提示出现，草稿回落当前值。
    await typeInto(input, '11');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(12);
    let hint = view.container.querySelector('.dn-options-hint');
    expect(hint).toBeTruthy();
    expect(hint.textContent).toBe('options.iconSizeInvalid'); // identity 翻译回显键名
    expect(input.value).toBe('12');
    // 非法值 257（超上限）同样回落。
    await typeInto(input, '257');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(12);
    expect(view.container.querySelector('.dn-options-hint')).toBeTruthy();
    // 非法值 20.5（非整数）同样回落。
    await typeInto(input, '20.5');
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().iconSize).toBe(12);
    hint = view.container.querySelector('.dn-options-hint');
    expect(hint).toBeTruthy();
    await view.unmount();
  });

  it('恢复默认：语言、图标大小与面板大小一并回落，按钮与图标大小设置同行（Q-12／D-21；D-24 修订；FR-020）', async () => {
    await act(async () => {
      await app.runtime.prefs.set({ language: 'zh', iconSize: 28, panelWidth: 500, panelHeight: 800 });
    });
    const { view } = await openOptions();
    // 恢复默认钮：图标大小设置行内唯一按钮（D-24 同行；D-25 单行化 .dn-options-row）。
    const restoreButton = view.container.querySelector('.dn-options-row button');
    expect(restoreButton, '恢复默认与图标大小设置同行').toBeTruthy();
    await click(restoreButton);
    expect(app.runtime.prefs.getSnapshot()).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(JSON.parse(storage.raw.get('dsh-note:prefs'))).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    // 控件状态同步回落。
    const select = view.container.querySelector('.dn-options select');
    expect(select.value).toBe('auto');
    expect(view.container.querySelector('.dn-options-size-input').value).toBe('20');
    expect(findByAria(view.container, 'input', 'options.panelWidth').value).toBe('380');
    expect(findByAria(view.container, 'input', 'options.panelHeight').value).toBe('640');
    await view.unmount();
  });

  it('面板大小：合法提交即生效并持久化，边界 320／1280 合法（FR-020／D-30）', async () => {
    const { view } = await openOptions();
    const widthInput = findByAria(view.container, 'input', 'options.panelWidth');
    expect(widthInput, '面板宽度控件存在').toBeTruthy();
    expect(widthInput.value).toBe('380');
    // 合法提交：500 生效并持久化。
    await typeInto(widthInput, '500');
    await act(async () => {
      widthInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelWidth).toBe(500);
    expect(JSON.parse(storage.raw.get('dsh-note:prefs')).panelWidth).toBe(500);
    // 边界值 320 合法（下限）。
    await typeInto(widthInput, '320');
    await act(async () => {
      widthInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelWidth).toBe(320);
    // 边界值 1280 合法（上限）。
    await typeInto(widthInput, '1280');
    await act(async () => {
      widthInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelWidth).toBe(1280);
    expect(view.container.querySelector('.dn-options-hint')).toBeNull();
    await view.unmount();
  });

  it('面板大小：越界与非整数回落默认并内联提示（FR-020／D-30）', async () => {
    const { view } = await openOptions();
    const heightInput = findByAria(view.container, 'input', 'options.panelHeight');
    expect(heightInput, '面板高度控件存在').toBeTruthy();
    expect(heightInput.value).toBe('640');
    // 越界 319（低于下限）：不提交，内联提示，草稿回落。
    await typeInto(heightInput, '319');
    await act(async () => {
      heightInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelHeight).toBe(640);
    const hint = view.container.querySelector('.dn-options-hint');
    expect(hint).toBeTruthy();
    expect(hint.textContent).toBe('options.panelSizeInvalid'); // identity 翻译回显键名
    expect(heightInput.value).toBe('640');
    // 越界 1281（超上限）与非整数 800.5 同样回落。
    await typeInto(heightInput, '1281');
    await act(async () => {
      heightInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelHeight).toBe(640);
    await typeInto(heightInput, '800.5');
    await act(async () => {
      heightInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(app.runtime.prefs.getSnapshot().panelHeight).toBe(640);
    await view.unmount();
  });

  it('面板卡片尺寸 prefs 驱动：设置变化即时反映到卡片内联样式（FR-020）', async () => {
    const view = mount(app.components['note-panel']);
    await view.render({ t: identityTranslate });
    await act(async () => {
      app.runtime.ui.setPanelOpen(true);
    });
    const card = view.container.querySelector('.dn-panel-card');
    expect(card.style.width).toBe('380px');
    expect(card.style.maxHeight).toBe('640px');
    await act(async () => {
      await app.runtime.prefs.set({ panelWidth: 500, panelHeight: 800 });
    });
    expect(card.style.width).toBe('500px');
    expect(card.style.maxHeight).toBe('800px');
    await view.unmount();
  });

  it('设置写入失败：经提示条报告（写穿语义＋原因映射）', async () => {
    const { view } = await openOptions();
    storage.setFailWrites(true);
    const select = view.container.querySelector('.dn-options select');
    await selectOption(select, 'zh');
    // 内存写穿（快照已更新），提示条报告存储写入失败。
    expect(app.runtime.prefs.getSnapshot().language).toBe('zh');
    const toast = view.container.querySelector('.dn-toast');
    expect(toast).toBeTruthy();
    // 提示文案为中文：语言覆盖已生效（写穿＋即时覆盖），提示条亦经覆盖语言渲染
    // ——覆盖范围及全部插件文本的证据（FR-016 裁决 1c）。
    expect(toast.textContent).toContain('保存失败：浏览器存储不可用或配额不足');
    await view.unmount();
  });
});