// 单元测试：notesStore（HLD 4.3、5.2、5.3；FR-003～FR-007、FR-011、FR-013）。
import { describe, it, expect, beforeEach } from 'vitest';
import { createModuleInstance, createMemoryStorage } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function storeWith(storage) {
  const adapter = seam.createStorageAdapter({ storage });
  return { store: seam.createNotesStore({ adapter }), adapter, storage };
}

describe('notesStore：全动作与持久化', () => {
  let ctx;
  beforeEach(() => {
    ctx = storeWith(createMemoryStorage());
  });

  it('createNote 填充实体字段并持久化（FR-003）', async () => {
    const result = await ctx.store.createNote('s1', 'first idea');
    expect(result.ok).toBe(true);
    const note = result.note;
    expect(note.id).toBeTruthy();
    expect(note.sessionId).toBe('s1');
    expect(note.content).toBe('first idea');
    expect(note.tags).toEqual([]);
    expect(note.pinned).toBe(false);
    expect(typeof note.createdAt).toBe('number');
    expect(note.updatedAt).toBe(note.createdAt);
    // 写穿：持久化到分区键（C-09）
    const stored = JSON.parse(ctx.storage.raw.get('dsh-note:s:s1'));
    expect(stored.notes).toHaveLength(1);
    expect(stored.notes[0].content).toBe('first idea');
  });

  it('createNote 空内容归一为空串', async () => {
    const result = await ctx.store.createNote('s1', null);
    expect(result.ok).toBe(true);
    expect(result.note.content).toBe('');
  });

  it('updateNote 更新内容并推进 updatedAt（FR-004）', async () => {
    const created = await ctx.store.createNote('s1', 'v1');
    const before = created.note.updatedAt;
    await new Promise((r) => setTimeout(r, 2));
    const result = await ctx.store.updateNote('s1', created.note.id, { content: 'v2' });
    expect(result.ok).toBe(true);
    const note = ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id);
    expect(note.content).toBe('v2');
    expect(note.updatedAt).toBeGreaterThanOrEqual(before);
  });

  it('updateNote 未找到条目：not-found', async () => {
    const result = await ctx.store.updateNote('s1', 'missing', { content: 'x' });
    expect(result).toEqual({ ok: false, reason: 'not-found' });
  });

  it('updateNote 内容未变：跳过 updatedAt 推进与发布（AC-02／D-09）', async () => {
    const created = await ctx.store.createNote('s1', 'same');
    const before = ctx.store.getSnapshot().notes[0].updatedAt;
    let notifications = 0;
    ctx.store.subscribe(() => { notifications += 1; });
    const result = await ctx.store.updateNote('s1', created.note.id, { content: 'same' });
    expect(result).toEqual({ ok: true, skipped: true });
    expect(ctx.store.getSnapshot().notes[0].updatedAt).toBe(before);
    expect(notifications).toBe(0); // 同引用抑制：无发布
  });

  it('updateNote 标签未变同样跳过；仅内容变化则应用', async () => {
    const created = await ctx.store.createNote('s1', 'base');
    const noteId = created.note.id;
    // 内容变化即应用
    const changed = await ctx.store.updateNote('s1', noteId, { content: 'base v2' });
    expect(changed.ok).toBe(true);
    expect(changed.skipped).toBeUndefined();
    // 再传相同内容＋相同标签：跳过
    const tags = ctx.store.getSnapshot().notes.find((n) => n.id === noteId).tags;
    const noop = await ctx.store.updateNote('s1', noteId, { content: 'base v2', tags });
    expect(noop).toEqual({ ok: true, skipped: true });
  });

  it('deleteNote 从内存与存储移除（FR-005）', async () => {
    const created = await ctx.store.createNote('s1', 'doomed');
    const result = await ctx.store.deleteNote('s1', created.note.id);
    expect(result.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes).toHaveLength(0);
    expect(JSON.parse(ctx.storage.raw.get('dsh-note:s:s1')).notes).toHaveLength(0);
  });

  it('togglePin 切换置顶并持久化（FR-007）', async () => {
    const created = await ctx.store.createNote('s1', 'pin me');
    const pinned = await ctx.store.togglePin('s1', created.note.id);
    expect(pinned.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id).pinned).toBe(true);
    const stored = JSON.parse(ctx.storage.raw.get('dsh-note:s:s1'));
    expect(stored.notes[0].pinned).toBe(true);
    const unpinned = await ctx.store.togglePin('s1', created.note.id);
    expect(unpinned.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id).pinned).toBe(false);
  });

  it('addTag／removeTag 维护扁平标签集合（FR-011）', async () => {
    const created = await ctx.store.createNote('s1', 'tagged');
    const added = await ctx.store.addTag('s1', created.note.id, ' work ');
    expect(added.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes[0].tags).toEqual(['work']);
    const removed = await ctx.store.removeTag('s1', created.note.id, 'work');
    expect(removed.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes[0].tags).toEqual([]);
  });

  it('addTag 拒绝空白、超长与重复', async () => {
    const created = await ctx.store.createNote('s1', 'tags');
    expect((await ctx.store.addTag('s1', created.note.id, '  ')).reason).toBe('invalid');
    expect((await ctx.store.addTag('s1', created.note.id, 'x'.repeat(seam.TAG_MAX_LENGTH + 1))).reason).toBe('invalid');
    await ctx.store.addTag('s1', created.note.id, 'dup');
    expect((await ctx.store.addTag('s1', created.note.id, 'dup')).reason).toBe('duplicate');
    expect(ctx.store.getSnapshot().notes[0].tags).toEqual(['dup']);
  });

  it('importNotes 重写 sessionId 归属当前会话并按策略执行（FR-013、C-12）', async () => {
    // 注意：createNote 的 id 为时间戳＋随机后缀（HLD 5.4），非字面量。
    const created = await ctx.store.createNote('s1', 'existing');
    const result = await ctx.store.importNotes('s1', [
      { id: created.note.id, sessionId: 'OTHER', content: 'imported-v2', tags: [], pinned: false, createdAt: 1, updatedAt: 999 },
      { id: 'fresh', sessionId: 'OTHER', content: 'new', tags: [], pinned: false, createdAt: 1, updatedAt: 5 },
    ], 'overwrite');
    expect(result.ok).toBe(true);
    expect(result.applied).toBe(2); // 冲突替换 1＋新合入 1
    const snapshot = ctx.store.getSnapshot();
    expect(snapshot.notes).toHaveLength(2);
    expect(snapshot.notes.every((n) => n.sessionId === 's1')).toBe(true);
    expect(snapshot.notes.find((n) => n.id === created.note.id).content).toBe('imported-v2');
  });

  it('持久化失败：保留内存状态并标记脏数据（HLD 5.3）', async () => {
    await ctx.store.createNote('s1', 'ok');
    ctx.storage.setFailWrites(true);
    const result = await ctx.store.updateNote('s1', ctx.store.getSnapshot().notes[0].id, { content: 'fails-to-persist' });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('write-failed');
    const snapshot = ctx.store.getSnapshot();
    expect(snapshot.dirty).toBe(true);
    expect(snapshot.notes[0].content).toBe('fails-to-persist'); // 内存状态保留
  });
});

describe('notesStore：加载与会话切换', () => {
  it('load 读取分区并发布 ready（含容量守卫估算）', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'a', sessionId: 's1', content: 'x', tags: [], pinned: false, createdAt: 1, updatedAt: 1 }] }));
    const { store } = storeWith(storage);
    await store.load('s1');
    const snapshot = store.getSnapshot();
    expect(snapshot.status).toBe('ready');
    expect(snapshot.sessionId).toBe('s1');
    expect(snapshot.notes).toHaveLength(1);
    expect(snapshot.capacityWarning).toBe(false);
  });

  it('load 空分区：ready 空列表', async () => {
    const { store } = storeWith(createMemoryStorage());
    await store.load('s1');
    expect(store.getSnapshot().status).toBe('ready');
    expect(store.getSnapshot().notes).toEqual([]);
  });

  it('load 损坏分区：error 态带 corrupt 原因', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', 'not json');
    const { store } = storeWith(storage);
    await store.load('s1');
    const snapshot = store.getSnapshot();
    expect(snapshot.status).toBe('error');
    expect(snapshot.error).toBe('corrupt');
  });

  it('load 同会话幂等：ready 后重复加载不重复读取', async () => {
    const storage = createMemoryStorage();
    const { store } = storeWith(storage);
    await store.load('s1');
    expect(storage.writeCount).toBe(1); // 仅 readMeta 写回默认封套
    await store.load('s1');
    expect(storage.writeCount).toBe(1);
  });

  it('会话切换重载：读取新分区（HLD 5.2 规则 4）', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'a1', sessionId: 's1', content: 'one', tags: [], pinned: false, createdAt: 1, updatedAt: 1 }] }));
    storage.raw.set('dsh-note:s:s2', JSON.stringify({ notes: [{ id: 'a2', sessionId: 's2', content: 'two', tags: [], pinned: false, createdAt: 1, updatedAt: 2 }] }));
    const { store } = storeWith(storage);
    await store.load('s1');
    await store.load('s2');
    const snapshot = store.getSnapshot();
    expect(snapshot.sessionId).toBe('s2');
    expect(snapshot.notes.map((n) => n.id)).toEqual(['a2']);
    await store.load('s1');
    expect(store.getSnapshot().notes.map((n) => n.id)).toEqual(['a1']);
  });

  it('并发切换：旧会话迟到结果被丢弃', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'slow', sessionId: 's1', content: 'slow', tags: [], pinned: false, createdAt: 1, updatedAt: 1 }] }));
    storage.raw.set('dsh-note:s:s2', JSON.stringify({ notes: [{ id: 'fast', sessionId: 's2', content: 'fast', tags: [], pinned: false, createdAt: 1, updatedAt: 2 }] }));
    const { store } = storeWith(storage);
    const slow = store.load('s1');
    const fast = store.load('s2');
    await Promise.all([slow, fast]);
    // 后发起的 load(s2) 胜出：s1 的迟到发布因会话不匹配被丢弃。
    const snapshot = store.getSnapshot();
    expect(snapshot.sessionId).toBe('s2');
    expect(snapshot.notes.map((n) => n.id)).toEqual(['fast']);
  });

  it('容量守卫：分区估算超阈值时置 capacityWarning（HLD 5.4）', async () => {
    const bigContent = 'x'.repeat((seam.CAPACITY_LIMIT_BYTES / 2) + 1024);
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'big', sessionId: 's1', content: bigContent, tags: [], pinned: false, createdAt: 1, updatedAt: 1 }] }));
    const { store } = storeWith(storage);
    await store.load('s1');
    expect(store.getSnapshot().capacityWarning).toBe(true);
  });
});

describe('notesStore：发布抑制（同引用不通知，HLD 5.2 规则 1）', () => {
  it('订阅者在无变化动作时不被通知', async () => {
    const { store } = storeWith(createMemoryStorage());
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    await store.load('s1'); // idle→loading→ready：通知 2 次
    const afterLoad = notifications;
    expect(afterLoad).toBeGreaterThanOrEqual(1);
    await store.load('s1'); // 同会话 ready：幂等早退，无通知
    expect(notifications).toBe(afterLoad);
    await store.togglePin('s1', 'missing'); // not-found：无发布
    expect(notifications).toBe(afterLoad);
  });

  it('有效动作触发通知', async () => {
    const { store } = storeWith(createMemoryStorage());
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    await store.createNote('s1', 'notify me');
    expect(notifications).toBeGreaterThanOrEqual(1);
  });
});

describe('notesStore：派生选择器组合（visibleNotes 语义）', () => {
  it('visibleNotes＝filterSortNotes 组合当前快照', async () => {
    const { store } = storeWith(createMemoryStorage());
    const a = await store.createNote('s1', 'alpha task');
    await store.createNote('s1', 'beta task');
    await store.togglePin('s1', a.note.id);
    const snapshot = store.getSnapshot();
    const visible = seam.filterSortNotes(snapshot.notes, { keyword: '' });
    expect(visible.map((n) => n.id)[0]).toBe(a.note.id); // 置顶恒顶
    expect(seam.allTagsOf(snapshot.notes)).toEqual([]);
    expect(seam.pinnedNotesOf(snapshot.notes).map((n) => n.id)).toEqual([a.note.id]);
  });
});