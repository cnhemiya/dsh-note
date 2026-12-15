// 单元测试：formatTimestamp、exportFileName、collectFocusables、trapTab。
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createModuleInstance } from '../fixtures/clientHarness.js';

const { seam } = createModuleInstance();

describe('formatTimestamp（locale 传递与回退）', () => {
  let savedLocale;
  beforeEach(() => {
    savedLocale = seam.runtime.locale;
  });
  afterEach(() => {
    seam.runtime.locale = savedLocale;
  });

  it('非法输入返回空串', () => {
    expect(seam.formatTimestamp('x')).toBe('');
    expect(seam.formatTimestamp(null)).toBe('');
    expect(seam.formatTimestamp(NaN)).toBe('');
    expect(seam.formatTimestamp(undefined)).toBe('');
  });

  it('合法时间戳返回非空本地化字符串', () => {
    expect(seam.formatTimestamp(1734256800000).length).toBeGreaterThan(0);
  });

  it('经 locale 服务活动语言传入 Intl', () => {
    seam.runtime.locale = { getSnapshot: () => ({ active: 'zh' }) };
    expect(seam.formatTimestamp(1734256800000).length).toBeGreaterThan(0);
    seam.runtime.locale = { getSnapshot: () => ({ active: 'en' }) };
    expect(seam.formatTimestamp(1734256800000).length).toBeGreaterThan(0);
  });

  it('locale 服务异常：回退浏览器默认', () => {
    seam.runtime.locale = {
      getSnapshot() { throw new Error('locale gone'); },
    };
    expect(seam.formatTimestamp(1734256800000).length).toBeGreaterThan(0);
  });

  it('活动语言为空串：回退浏览器默认', () => {
    seam.runtime.locale = { getSnapshot: () => ({ active: '' }) };
    expect(seam.formatTimestamp(1734256800000).length).toBeGreaterThan(0);
  });
});

describe('exportFileName（Q-10 暂定命名）', () => {
  it('形态 dsh-note-<会话前缀>-<时间戳>.json', () => {
    const name = seam.exportFileName('sess-abc-123456789');
    expect(name).toMatch(/^dsh-note-sess-abc-\d{4}-\d{2}-\d{2}\d{6}\.json$/);
  });

  it('会话标识截断为 8 字符', () => {
    const name = seam.exportFileName('abcdefgh-ijkl');
    expect(name.startsWith('dsh-note-abcdefgh-')).toBe(true);
  });

  it('空会话标识回退 session', () => {
    expect(seam.exportFileName('')).toMatch(/^dsh-note-session-\d{4}-\d{2}-\d{2}\d{6}\.json$/);
    expect(seam.exportFileName(null)).toMatch(/^dsh-note-session-/);
  });
});

describe('collectFocusables：可见可聚焦元素收集', () => {
  let savedDocument;
  beforeEach(() => {
    savedDocument = globalThis.document;
    globalThis.document = { activeElement: null };
  });
  afterEach(() => {
    globalThis.document = savedDocument;
  });

  function fakeRoot(items) {
    return { querySelectorAll: () => items };
  }

  it('按尺寸过滤：零尺寸非活动元素剔除', () => {
    const visible = { offsetWidth: 10, offsetHeight: 10 };
    const hidden = { offsetWidth: 0, offsetHeight: 0 };
    expect(seam.collectFocusables(fakeRoot([visible, hidden]))).toEqual([visible]);
  });

  it('零尺寸但为当前活动元素：保留', () => {
    const hidden = { offsetWidth: 0, offsetHeight: 0 };
    globalThis.document.activeElement = hidden;
    expect(seam.collectFocusables(fakeRoot([hidden]))).toEqual([hidden]);
  });

  it('无根节点或无 querySelectorAll：返回空集', () => {
    expect(seam.collectFocusables(null)).toEqual([]);
    expect(seam.collectFocusables({})).toEqual([]);
  });
});

describe('trapTab：焦点陷阱（含根节点逃逸拦截）', () => {
  let savedDocument;
  let focused;
  let prevented;
  let first;
  let mid;
  let last;
  let root;

  beforeEach(() => {
    savedDocument = globalThis.document;
    focused = [];
    prevented = [];
    const mk = (name) => ({ offsetWidth: 10, offsetHeight: 10, focus: () => focused.push(name) });
    first = mk('first');
    mid = mk('mid');
    last = mk('last');
    root = { querySelectorAll: () => [first, mid, last] };
    globalThis.document = { activeElement: null };
  });
  afterEach(() => {
    globalThis.document = savedDocument;
  });

  function evt(shiftKey) {
    return { key: 'Tab', shiftKey, preventDefault: () => prevented.push(shiftKey ? 'shift' : 'tab') };
  }

  it('焦点在面板根节点（卡外）：Shift+Tab 拦截环回末位', () => {
    globalThis.document.activeElement = root; // 打开时焦点在 root（tabIndex -1）
    seam.trapTab(evt(true), root);
    expect(prevented).toEqual(['shift']);
    expect(focused).toEqual(['last']);
  });

  it('焦点在面板根节点：Tab 拦截环回首位', () => {
    globalThis.document.activeElement = root;
    seam.trapTab(evt(false), root);
    expect(prevented).toEqual(['tab']);
    expect(focused).toEqual(['first']);
  });

  it('首位 Shift+Tab：环回末位', () => {
    globalThis.document.activeElement = first;
    seam.trapTab(evt(true), root);
    expect(prevented).toEqual(['shift']);
    expect(focused).toEqual(['last']);
  });

  it('末位 Tab：环回首位', () => {
    globalThis.document.activeElement = last;
    seam.trapTab(evt(false), root);
    expect(prevented).toEqual(['tab']);
    expect(focused).toEqual(['first']);
  });

  it('中位 Shift+Tab：不拦截（浏览器默认回退一位）', () => {
    globalThis.document.activeElement = mid;
    seam.trapTab(evt(true), root);
    expect(prevented).toEqual([]);
    expect(focused).toEqual([]);
  });

  it('中位 Tab：不拦截', () => {
    globalThis.document.activeElement = mid;
    seam.trapTab(evt(false), root);
    expect(prevented).toEqual([]);
    expect(focused).toEqual([]);
  });

  it('无卡内元素：安全早退', () => {
    globalThis.document.activeElement = first;
    seam.trapTab(evt(false), { querySelectorAll: () => [] });
    expect(prevented).toEqual([]);
  });
});