// 集成测试：注册层、端到端流程（node 环境；内存 KV 存储注入）。
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  applyPlugin,
  createFakeInputActions,
  createMemoryStorage,
  stubLocalStorage,
} from '../fixtures/clientHarness.js';

describe('注册层（T-004 验收）', () => {
  let storage;
  let restore;
  beforeEach(() => {
    storage = createMemoryStorage();
    restore = stubLocalStorage(storage);
  });
  afterEach(() => {
    restore();
  });

  it('工厂配置：id 等于包名，inject 声明 slots 与 locale', () => {
    const { mod, spec } = applyPlugin();
    expect(spec.id).toBe('@local/dsh-note');
    expect(mod.inject).toEqual(['slots', 'locale']);
  });

  it('三个自有 id 注册于三槽位，order 为暂定值（C-08；v0.1.3 修订 AC-03）', () => {
    const { fake } = applyPlugin();
    const injections = fake.registrations.filter((r) => r.kind === 'inject');
    expect(injections.map((r) => r.slot)).toEqual([
      'conversation.input.right',
      'conversation.composer.dock',
      'shell.overlay',
    ]);
    const regs = fake.registrations.filter((r) => r.kind === 'register');
    const byId = Object.fromEntries(regs.map((r) => [r.opts.id, r]));
    expect(byId['note-entry'].opts.name).toBe('conversation.input.right');
    expect(byId['note-entry'].opts.order).toBe(2);
    expect(byId['note-pinned-strip'].opts.name).toBe('conversation.composer.dock');
    expect(byId['note-pinned-strip'].opts.order).toBe(3);
    expect(byId['note-panel'].opts.name).toBe('shell.overlay');
    expect(byId['note-panel'].opts.order).toBe(20);
    for (const reg of regs) {
      expect(reg.opts.locale).toBe('dshNote');
      expect(typeof reg.opts.label).toBe('function'); // thunk 随 locale 更新
      expect(typeof reg.component).toBe('function');
    }
  });

  it('locale 字典成对注册且键集一致（en/zh 双语平衡）', () => {
    const { fake } = applyPlugin();
    expect(fake.localeRegistrations).toHaveLength(1);
    const entry = fake.localeRegistrations[0];
    expect(entry.ns).toBe('dshNote');
    const enKeys = Object.keys(entry.dicts.en).sort();
    const zhKeys = Object.keys(entry.dicts.zh).sort();
    expect(zhKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(0);
  });

  it('资源在所属效果中登记（注册即效果）', () => {
    const { fake } = applyPlugin();
    const labels = fake.effects.map((e) => e.label);
    expect(labels).toContain('dsh-note: locale dictionaries');
    for (const effect of fake.effects) {
      expect(typeof effect.dispose).toBe('function');
    }
  });
});

describe('端到端：新建→持久化→列表→置顶→快捷条一致性', () => {
  let storage;
  let restore;
  let app;
  beforeEach(() => {
    storage = createMemoryStorage();
    restore = stubLocalStorage(storage);
    app = applyPlugin();
  });
  afterEach(() => {
    restore();
  });

  it('全链路一致（FR-003～FR-008）', async () => {
    const { runtime, seam } = app;
    await runtime.store.load('s1');
    expect(runtime.store.getSnapshot().status).toBe('ready');

    // 新建并持久化（FR-003）
    const created = await runtime.store.createNote('s1', 'quick idea');
    expect(created.ok).toBe(true);
    const storedAfterCreate = JSON.parse(storage.raw.get('dsh-note:s:s1'));
    expect(storedAfterCreate.notes).toHaveLength(1);
    expect(storedAfterCreate.notes[0].content).toBe('quick idea');

    // 列表一致（FR-006）
    expect(runtime.store.getSnapshot().notes.map((n) => n.id)).toEqual([created.note.id]);

    // 置顶后快捷条选择器一致（FR-007、FR-008）
    await runtime.store.togglePin('s1', created.note.id);
    const pinned = seam.pinnedNotesOf(runtime.store.getSnapshot().notes);
    expect(pinned.map((n) => n.id)).toEqual([created.note.id]);
    expect(JSON.parse(storage.raw.get('dsh-note:s:s1')).notes[0].pinned).toBe(true);

    // 编辑并持久化（FR-004）
    await runtime.store.updateNote('s1', created.note.id, { content: 'quick idea v2' });
    expect(JSON.parse(storage.raw.get('dsh-note:s:s1')).notes[0].content).toBe('quick idea v2');
    expect(runtime.store.getSnapshot().notes[0].content).toBe('quick idea v2');

    // 删除并持久化（FR-005）
    await runtime.store.deleteNote('s1', created.note.id);
    expect(JSON.parse(storage.raw.get('dsh-note:s:s1')).notes).toHaveLength(0);
    expect(runtime.store.getSnapshot().notes).toHaveLength(0);
  });
});

describe('端到端：会话切换重载与旧快照丢弃（C-12）', () => {
  let storage;
  let restore;
  beforeEach(() => {
    storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({
      notes: [{ id: 'a1', sessionId: 's1', content: 'one', pinned: false, createdAt: 1, updatedAt: 1 }],
    }));
    storage.raw.set('dsh-note:s:s2', JSON.stringify({
      notes: [{ id: 'a2', sessionId: 's2', content: 'two', pinned: false, createdAt: 1, updatedAt: 2 }],
    }));
    restore = stubLocalStorage(storage);
  });
  afterEach(() => {
    restore();
  });

  it('切换读取新分区；回切读回原分区', async () => {
    const app = applyPlugin();
    await app.runtime.store.load('s1');
    expect(app.runtime.store.getSnapshot().notes.map((n) => n.id)).toEqual(['a1']);
    await app.runtime.store.load('s2');
    expect(app.runtime.store.getSnapshot().notes.map((n) => n.id)).toEqual(['a2']);
    await app.runtime.store.load('s1');
    expect(app.runtime.store.getSnapshot().notes.map((n) => n.id)).toEqual(['a1']);
  });

  it('并发切换时旧会话迟到结果丢弃', async () => {
    const app = applyPlugin();
    const slow = app.runtime.store.load('s1');
    const fast = app.runtime.store.load('s2');
    await Promise.all([slow, fast]);
    const snapshot = app.runtime.store.getSnapshot();
    expect(snapshot.sessionId).toBe('s2');
    expect(snapshot.notes.map((n) => n.id)).toEqual(['a2']);
  });

  it('空会话标识回到 idle', async () => {
    const app = applyPlugin();
    await app.runtime.store.load('s1');
    await app.runtime.store.load(null);
    expect(app.runtime.store.getSnapshot().status).toBe('idle');
    expect(app.runtime.store.getSnapshot().sessionId).toBeNull();
  });
});

describe('端到端：导入 plan→apply→存储状态全链路（FR-013）', () => {
  let storage;
  let restore;
  beforeEach(() => {
    storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({
      notes: [{ id: 'a', sessionId: 's1', content: 'local-a', pinned: false, createdAt: 1, updatedAt: 10 }],
    }));
    restore = stubLocalStorage(storage);
  });
  afterEach(() => {
    restore();
  });

  it('导出文件经解析、预览、策略执行后落存储', async () => {
    const app = applyPlugin();
    const { seam } = app;
    await app.runtime.store.load('s1');
    const existing = app.runtime.store.getSnapshot().notes;

      // 构造导出文件（模拟另一会话导出）；首条保留 tags 为旧形态条目，规范化忽略（AC-04）。
      const exported = seam.serializeExport({
        sessionId: 'other',
        notes: [
          { id: 'a', sessionId: 'other', content: 'imported-a', tags: ['imp'], pinned: false, createdAt: 1, updatedAt: 99 },
          { id: 'z', sessionId: 'other', content: 'imported-z', pinned: false, createdAt: 1, updatedAt: 5 },
        ],
      });
    const parsed = seam.parseImport(exported);
    expect(parsed.ok).toBe(true);

    // 预览：同 id 异版本计冲突
    const plan = seam.planImport(existing, parsed.notes);
    expect(plan.total).toBe(2);
    expect(plan.conflictCount).toBe(1);
    expect(plan.conflictIds).toEqual(['a']);

    // 策略执行：覆盖
    const result = await app.runtime.store.importNotes('s1', parsed.notes, 'overwrite');
    expect(result.ok).toBe(true);
    expect(result.applied).toBe(2);
    expect(result.skipped).toBe(0);

    // 存储状态核对：归属当前会话、冲突项被替换、新条合入
    const stored = JSON.parse(storage.raw.get('dsh-note:s:s1'));
    expect(stored.notes).toHaveLength(2);
    const storedA = stored.notes.find((n) => n.id === 'a');
    expect(storedA.content).toBe('imported-a');
    expect(storedA.sessionId).toBe('s1');
    expect(stored.notes.find((n) => n.id === 'z').sessionId).toBe('s1');
  });

  it('跳过策略保留本地冲突项', async () => {
    const app = applyPlugin();
    await app.runtime.store.load('s1');
    const result = await app.runtime.store.importNotes('s1', [
      { id: 'a', sessionId: 'other', content: 'imported-a', pinned: false, createdAt: 1, updatedAt: 99 },
    ], 'skip');
    expect(result.applied).toBe(0);
    expect(result.skipped).toBe(1);
    const stored = JSON.parse(storage.raw.get('dsh-note:s:s1'));
    expect(stored.notes[0].content).toBe('local-a');
  });
});

describe('端到端：面板发送→sendBridge→假 inputActions（FR-014 L1）', () => {
  let storage;
  let restore;
  beforeEach(() => {
    storage = createMemoryStorage();
    restore = stubLocalStorage(storage);
  });
  afterEach(() => {
    restore();
  });

  it('发送链路：captureInsertion＋insertText 携带便签内容', async () => {
    const app = applyPlugin();
    const fake = createFakeInputActions();
    app.runtime.bridge.setActions(fake); // 模拟 dock 占用组件同步
    const result = app.runtime.bridge.send('send me');
    expect(result).toEqual({ ok: true });
    const insert = fake.calls.find((c) => c.method === 'insertText');
    expect(insert.text).toBe('send me');
  });

  it('重试后成功与最终失败原因', async () => {
    const app = applyPlugin();
    const fake = createFakeInputActions({ falseCount: 1 });
    app.runtime.bridge.setActions(fake);
    expect(app.runtime.bridge.send('retry')).toEqual({ ok: true });

    const alwaysFalse = createFakeInputActions({ falseCount: 2 });
    app.runtime.bridge.setActions(alwaysFalse);
    expect(app.runtime.bridge.send('nope')).toEqual({ ok: false, reason: 'rejected' });
  });

  it('无动作面时发送报 no-input', () => {
    const app = applyPlugin();
    expect(app.runtime.bridge.send('orphan')).toEqual({ ok: false, reason: 'no-input' });
  });
});
