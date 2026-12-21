// 单元测试：notesStore（HLD 4.3、5.2、5.3；FR-003～FR-007、FR-013；v0.3.0 全局池 C-17／AC-06）。
import { describe, it, expect, beforeEach } from 'vitest';
import { createModuleInstance, createMemoryStorage } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function storeWith(storage) {
  const adapter = seam.createStorageAdapter({ storage });
  return { store: seam.createNotesStore({ adapter }), adapter, storage };
}

describe('notesStore：全动作与持久化（v0.3.0 全局池）', () => {
  let ctx;
  beforeEach(() => {
    ctx = storeWith(createMemoryStorage());
  });

  it('createNote 填充实体字段并持久化（FR-003；无 sessionId）', async () => {
    const result = await ctx.store.createNote('first idea');
    expect(result.ok).toBe(true);
    const note = result.note;
    expect(note.id).toBeTruthy();
    expect('sessionId' in note).toBe(false); // v0.3.0：实体无会话（AC-06）
    expect(note.content).toBe('first idea');
    expect(note.tags).toBeUndefined(); // v0.1.3 实体不含 tags（AC-04）
    expect(note.pinned).toBe(false);
    expect(typeof note.createdAt).toBe('number');
    expect(note.updatedAt).toBe(note.createdAt);
    // 写穿：持久化到全局池键（C-09）
    const stored = JSON.parse(ctx.storage.raw.get('dsh-note:notes'));
    expect(stored.notes).toHaveLength(1);
    expect(stored.notes[0].content).toBe('first idea');
  });

  it('createNote 空内容归一为空串', async () => {
    const result = await ctx.store.createNote(null);
    expect(result.ok).toBe(true);
    expect(result.note.content).toBe('');
  });

  it('updateNote 更新内容并推进 updatedAt（FR-004）', async () => {
    const created = await ctx.store.createNote('v1');
    const before = created.note.updatedAt;
    await new Promise((r) => setTimeout(r, 2));
    const result = await ctx.store.updateNote(created.note.id, { content: 'v2' });
    expect(result.ok).toBe(true);
    const note = ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id);
    expect(note.content).toBe('v2');
    expect(note.updatedAt).toBeGreaterThanOrEqual(before);
  });

  it('updateNote 未找到条目：not-found', async () => {
    const result = await ctx.store.updateNote('missing', { content: 'x' });
    expect(result).toEqual({ ok: false, reason: 'not-found' });
  });

  it('updateNote 内容未变：跳过 updatedAt 推进与发布（AC-02／D-09）', async () => {
    const created = await ctx.store.createNote('same');
    const before = ctx.store.getSnapshot().notes[0].updatedAt;
    let notifications = 0;
    ctx.store.subscribe(() => { notifications += 1; });
    const result = await ctx.store.updateNote(created.note.id, { content: 'same' });
    expect(result).toEqual({ ok: true, skipped: true });
    expect(ctx.store.getSnapshot().notes[0].updatedAt).toBe(before);
    expect(notifications).toBe(0); // 同引用抑制：无发布
  });

  it('updateNote 的 tags 补丁被忽略：实体无 tags 字段（AC-04）', async () => {
    const created = await ctx.store.createNote('base');
    const noteId = created.note.id;
    const changed = await ctx.store.updateNote(noteId, { content: 'base v2', tags: ['x'] });
    expect(changed.ok).toBe(true);
    expect(changed.skipped).toBeUndefined();
    const note = ctx.store.getSnapshot().notes.find((n) => n.id === noteId);
    expect(note.content).toBe('base v2');
    expect(note.tags).toBeUndefined();
  });

  it('deleteNote 从内存与存储移除（FR-005）', async () => {
    const created = await ctx.store.createNote('doomed');
    const result = await ctx.store.deleteNote(created.note.id);
    expect(result.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes).toHaveLength(0);
    expect(JSON.parse(ctx.storage.raw.get('dsh-note:notes')).notes).toHaveLength(0);
  });

  it('togglePin 切换置顶并持久化（FR-007）', async () => {
    const created = await ctx.store.createNote('pin me');
    const pinned = await ctx.store.togglePin(created.note.id);
    expect(pinned.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id).pinned).toBe(true);
    const stored = JSON.parse(ctx.storage.raw.get('dsh-note:notes'));
    expect(stored.notes[0].pinned).toBe(true);
    const unpinned = await ctx.store.togglePin(created.note.id);
    expect(unpinned.ok).toBe(true);
    expect(ctx.store.getSnapshot().notes.find((n) => n.id === created.note.id).pinned).toBe(false);
  });

  it('标签相关 API 已移除（AC-04）：addTag／removeTag／allTagsOf／TAG_MAX_LENGTH', () => {
    expect(ctx.store.addTag).toBeUndefined();
    expect(ctx.store.removeTag).toBeUndefined();
    expect(seam.allTagsOf).toBeUndefined();
    expect(seam.TAG_MAX_LENGTH).toBeUndefined();
  });

  it('importNotes 入站不再赋 sessionId 并按策略执行（FR-013；C-17）', async () => {
    // 注意：createNote 的 id 为时间戳＋随机后缀（HLD 5.4），非字面量。
    const created = await ctx.store.createNote('existing');
    const result = await ctx.store.importNotes([
      { id: created.note.id, sessionId: 'OTHER', content: 'imported-v2', pinned: false, createdAt: 1, updatedAt: 999 },
      { id: 'fresh', sessionId: 'OTHER', content: 'new', pinned: false, createdAt: 1, updatedAt: 5 },
    ], 'overwrite');
    expect(result.ok).toBe(true);
    expect(result.applied).toBe(2); // 冲突替换 1＋新合入 1
    const snapshot = ctx.store.getSnapshot();
    expect(snapshot.notes).toHaveLength(2);
    expect(snapshot.notes.every((n) => !('sessionId' in n))).toBe(true); // 全局池无会话归属
    expect(snapshot.notes.find((n) => n.id === created.note.id).content).toBe('imported-v2');
  });

  it('持久化失败：保留内存状态并标记脏数据（HLD 5.3）', async () => {
    await ctx.store.createNote('ok');
    ctx.storage.setFailWrites(true);
    const result = await ctx.store.updateNote(ctx.store.getSnapshot().notes[0].id, { content: 'fails-to-persist' });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('write-failed');
    const snapshot = ctx.store.getSnapshot();
    expect(snapshot.dirty).toBe(true);
    expect(snapshot.notes[0].content).toBe('fails-to-persist'); // 内存状态保留
  });
});

describe('notesStore：加载与全局池（v0.3.0，C-17）', () => {
  it('load 读取全局池并发布 ready（含容量守卫估算；快照无 sessionId）', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:notes', JSON.stringify({ notes: [{ id: 'a', content: 'x', pinned: false, createdAt: 1, updatedAt: 1 }] }));
    const { store } = storeWith(storage);
    await store.load();
    const snapshot = store.getSnapshot();
    expect(snapshot.status).toBe('ready');
    expect(snapshot.notes).toHaveLength(1);
    expect(snapshot.capacityWarning).toBe(false);
    expect('sessionId' in snapshot).toBe(false); // v0.3.0：快照无会话维度
  });

  it('load 空池：ready 空列表', async () => {
    const { store } = storeWith(createMemoryStorage());
    await store.load();
    expect(store.getSnapshot().status).toBe('ready');
    expect(store.getSnapshot().notes).toEqual([]);
  });

  it('load 损坏池：error 态带 corrupt 原因', async () => {
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:notes', 'not json');
    const { store } = storeWith(storage);
    await store.load();
    const snapshot = store.getSnapshot();
    expect(snapshot.status).toBe('error');
    expect(snapshot.error).toBe('corrupt');
  });

  it('load 幂等：ready 后重复加载不重复读取', async () => {
    const storage = createMemoryStorage();
    const { store } = storeWith(storage);
    await store.load();
    expect(storage.writeCount).toBe(1); // 仅 readMeta 写回默认封套
    await store.load();
    expect(storage.writeCount).toBe(1);
  });

  it('并发 load 幂等：status 去重，后调用跳过', async () => {
    const storage = createMemoryStorage();
    const { store } = storeWith(storage);
    await Promise.all([store.load(), store.load()]);
    expect(store.getSnapshot().status).toBe('ready');
    expect(storage.writeCount).toBe(1); // 仅一次 readMeta 封套写回
  });

  it('容量守卫：池估算超阈值时置 capacityWarning（HLD 5.4）', async () => {
    const bigContent = 'x'.repeat((seam.CAPACITY_LIMIT_BYTES / 2) + 1024);
    const storage = createMemoryStorage();
    storage.raw.set('dsh-note:notes', JSON.stringify({ notes: [{ id: 'big', content: bigContent, pinned: false, createdAt: 1, updatedAt: 1 }] }));
    const { store } = storeWith(storage);
    await store.load();
    expect(store.getSnapshot().capacityWarning).toBe(true);
  });

  it('全局池跨对话可见：单一快照与单一全局池键、无会话维度（C-17 核心语义）', async () => {
    const { store, storage } = storeWith(createMemoryStorage());
    await store.load();
    await store.createNote('shared note');
    const snapshot = store.getSnapshot();
    expect(snapshot.notes).toHaveLength(1);
    expect(snapshot.notes[0].content).toBe('shared note');
    expect('sessionId' in snapshot).toBe(false);
    // 持久层为单一全局池键、无会话分区键（存储层跨对话共享）。
    expect(storage.raw.has('dsh-note:notes')).toBe(true);
    const sessionKeys = Array.from(storage.raw.keys()).filter((k) => k.indexOf('dsh-note:s:') === 0);
    expect(sessionKeys).toEqual([]);
  });
});

describe('notesStore：发布抑制（同引用不通知，HLD 5.2 规则 1）', () => {
  it('订阅者在无变化动作时不被通知', async () => {
    const { store } = storeWith(createMemoryStorage());
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    await store.load(); // idle→loading→ready：通知若干次
    const afterLoad = notifications;
    expect(afterLoad).toBeGreaterThanOrEqual(1);
    await store.load(); // 已 ready：幂等早退，无通知
    expect(notifications).toBe(afterLoad);
    await store.togglePin('missing'); // not-found：无发布
    expect(notifications).toBe(afterLoad);
  });

  it('有效动作触发通知', async () => {
    const { store } = storeWith(createMemoryStorage());
    let notifications = 0;
    store.subscribe(() => { notifications += 1; });
    await store.createNote('notify me');
    expect(notifications).toBeGreaterThanOrEqual(1);
  });
});

describe('notesStore：派生选择器组合（visibleNotes 语义）', () => {
  it('visibleNotes＝filterSortNotes 组合当前快照', async () => {
    const { store } = storeWith(createMemoryStorage());
    const a = await store.createNote('alpha task');
    await store.createNote('beta task');
    await store.togglePin(a.note.id);
    const snapshot = store.getSnapshot();
    const visible = seam.filterSortNotes(snapshot.notes, { keyword: '' });
    expect(visible.map((n) => n.id)[0]).toBe(a.note.id); // 置顶恒顶
    expect(seam.pinnedNotesOf(snapshot.notes).map((n) => n.id)).toEqual([a.note.id]);
  });
});