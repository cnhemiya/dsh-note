// 单元测试：uiStore 与 toast 源（HLD 4.3；非持久化 UI 状态）；
// 另含提示条时长按级别映射（T-040／D-33；AC-08）。
import { describe, it, expect } from 'vitest';
import { createModuleInstance } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

describe('uiStore：状态与发布', () => {
  it('初始状态：关闭、无会话、无编辑对象', () => {
    const ui = seam.createUiStore();
    expect(ui.getSnapshot()).toEqual({ panelOpen: false, currentSessionId: null, activeNoteId: null });
  });

  it('setPanelOpen 开合', () => {
    const ui = seam.createUiStore();
    ui.setPanelOpen(true);
    expect(ui.getSnapshot().panelOpen).toBe(true);
    ui.setPanelOpen(false);
    expect(ui.getSnapshot().panelOpen).toBe(false);
  });

  it('setCurrentSessionId 切换会话并重置编辑对象（会话隔离，C-12）', () => {
    const ui = seam.createUiStore();
    ui.setCurrentSessionId('s1');
    ui.setActiveNoteId('n1');
    expect(ui.getSnapshot().activeNoteId).toBe('n1');
    ui.setCurrentSessionId('s2');
    expect(ui.getSnapshot().currentSessionId).toBe('s2');
    expect(ui.getSnapshot().activeNoteId).toBeNull();
  });

  it('同会话重复写入：无发布（同引用抑制）', () => {
    const ui = seam.createUiStore();
    ui.setCurrentSessionId('s1');
    let notifications = 0;
    ui.subscribe(() => { notifications += 1; });
    ui.setCurrentSessionId('s1'); // 同值：早退
    expect(notifications).toBe(0);
    ui.setPanelOpen(true);
    expect(notifications).toBe(1);
    ui.setPanelOpen(true); // 同值：早退
    expect(notifications).toBe(1);
  });

  it('setActiveNoteId 与空值归一', () => {
    const ui = seam.createUiStore();
    ui.setActiveNoteId('n1');
    expect(ui.getSnapshot().activeNoteId).toBe('n1');
    ui.setActiveNoteId(null);
    expect(ui.getSnapshot().activeNoteId).toBeNull();
    ui.setActiveNoteId('');
    expect(ui.getSnapshot().activeNoteId).toBeNull();
  });

  it('订阅清理：取消后不再通知', () => {
    const ui = seam.createUiStore();
    let notifications = 0;
    const off = ui.subscribe(() => { notifications += 1; });
    ui.setPanelOpen(true);
    expect(notifications).toBe(1);
    off();
    ui.setPanelOpen(false);
    expect(notifications).toBe(1);
  });
});

describe('toast 源：生命周期', () => {
  it('report 置提示并递增 seq', () => {
    const toast = seam.createToastSource();
    expect(toast.getSnapshot().notice).toBeNull();
    toast.report('info', 'panel.saved');
    const first = toast.getSnapshot().notice;
    expect(first.key).toBe('panel.saved');
    expect(first.level).toBe('info');
    expect(first.seq).toBe(1);
    toast.report('error', 'panel.deleted');
    const second = toast.getSnapshot().notice;
    expect(second.key).toBe('panel.deleted');
    expect(second.level).toBe('error');
    expect(second.seq).toBe(2);
  });

  it('非法级别归一为 info', () => {
    const toast = seam.createToastSource();
    toast.report('weird', 'panel.saved');
    expect(toast.getSnapshot().notice.level).toBe('info');
  });

  it('params 缺省为空对象', () => {
    const toast = seam.createToastSource();
    toast.report('info', 'panel.exportOk');
    expect(toast.getSnapshot().notice.params).toEqual({});
    toast.report('info', 'panel.exportOk', { count: 3 });
    expect(toast.getSnapshot().notice.params).toEqual({ count: 3 });
  });

  it('dismiss 清空；已空时 dismiss 不发布', () => {
    const toast = seam.createToastSource();
    let notifications = 0;
    toast.subscribe(() => { notifications += 1; });
    toast.report('info', 'panel.saved');
    expect(notifications).toBe(1);
    toast.dismiss();
    expect(notifications).toBe(2);
    expect(toast.getSnapshot().notice).toBeNull();
    toast.dismiss(); // 已空：早退
    expect(notifications).toBe(2);
  });

  it('订阅清理', () => {
    const toast = seam.createToastSource();
    let notifications = 0;
    const off = toast.subscribe(() => { notifications += 1; });
    toast.report('info', 'panel.saved');
    expect(notifications).toBe(1);
    off();
    toast.report('info', 'panel.deleted');
    expect(notifications).toBe(1);
  });
});

describe('提示条时长（T-040／D-33；AC-08 按级别区分）', () => {
  it('成功／info 类 2 秒、错误类 4 秒', () => {
    expect(seam.toastDurationMs('info')).toBe(2000);
    expect(seam.toastDurationMs('error')).toBe(4000);
  });

  it('未知级别回落 info 类时长', () => {
    expect(seam.toastDurationMs(undefined)).toBe(2000);
    expect(seam.toastDurationMs('warning')).toBe(2000);
  });

  it('时长参数单一出处 config.js：旧 TOAST_DISMISS_MS 已退役', () => {
    expect(seam.INFO_TOAST_MS).toBe(2000);
    expect(seam.ERROR_TOAST_MS).toBe(4000);
    expect(seam.TOAST_DISMISS_MS).toBeUndefined();
  });
});
