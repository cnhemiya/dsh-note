// 单元测试：sendBridge（HLD 4.3；FR-014；决策 D-04 主路径）。
import { describe, it, expect } from 'vitest';
import { createModuleInstance, createFakeInputActions } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

describe('sendBridge：L1 主路径', () => {
  it('captureInsertion＋insertText 写入内容并返回成功', () => {
    const bridge = seam.createSendBridge();
    const fake = createFakeInputActions();
    bridge.setActions(fake);
    const result = bridge.send('note content');
    expect(result).toEqual({ ok: true });
    expect(fake.calls.map((c) => c.method)).toEqual(['captureInsertion', 'insertText']);
    expect(fake.calls[1].text).toBe('note content');
    expect(fake.calls[1].span).toEqual({ rev: 1 });
  });

  it('insertText 返回 false 时重新 captureInsertion 重试一次', () => {
    const bridge = seam.createSendBridge();
    const fake = createFakeInputActions({ falseCount: 1 });
    bridge.setActions(fake);
    const result = bridge.send('retry me');
    expect(result).toEqual({ ok: true });
    const methods = fake.calls.map((c) => c.method);
    expect(methods).toEqual(['captureInsertion', 'insertText', 'captureInsertion', 'insertText']);
  });

  it('两次均 false：报 rejected，且只重试一次', () => {
    const bridge = seam.createSendBridge();
    const fake = createFakeInputActions({ falseCount: 2 });
    bridge.setActions(fake);
    const result = bridge.send('always false');
    expect(result).toEqual({ ok: false, reason: 'rejected' });
    expect(fake.calls.filter((c) => c.method === 'insertText')).toHaveLength(2);
  });

  it('insertText 抛异常按失败处理并报 rejected', () => {
    const bridge = seam.createSendBridge();
    bridge.setActions({
      captureInsertion: () => ({}),
      insertText() { throw new Error('editor gone'); },
    });
    expect(bridge.send('x')).toEqual({ ok: false, reason: 'rejected' });
  });

  it('无动作面：no-input', () => {
    const bridge = seam.createSendBridge();
    expect(bridge.send('x')).toEqual({ ok: false, reason: 'no-input' });
    bridge.setActions({}); // 缺方法同样视为不可用
    expect(bridge.send('x')).toEqual({ ok: false, reason: 'no-input' });
    bridge.setActions(null);
    expect(bridge.getActions()).toBeNull();
  });

  it('空内容：empty，且不触达 insertText', () => {
    const bridge = seam.createSendBridge();
    const fake = createFakeInputActions();
    bridge.setActions(fake);
    expect(bridge.send('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(bridge.send('')).toEqual({ ok: false, reason: 'empty' });
    expect(bridge.send(null)).toEqual({ ok: false, reason: 'empty' });
    expect(fake.calls).toHaveLength(0);
  });

  it('setActions 同步最新引用（dock 占用组件写入语义）', () => {
    const bridge = seam.createSendBridge();
    const first = createFakeInputActions();
    const second = createFakeInputActions();
    bridge.setActions(first);
    expect(bridge.getActions()).toBe(first);
    bridge.setActions(second);
    expect(bridge.getActions()).toBe(second);
    bridge.send('via second');
    expect(second.calls).toHaveLength(2);
    expect(first.calls).toHaveLength(0);
  });
});