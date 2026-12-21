// 单元测试：storageAdapter（HLD 5.4；契约 C-09、C-10；v0.3.0 全局池 C-17／AC-06）。
import { describe, it, expect, beforeEach } from 'vitest';
import { createModuleInstance, createMemoryStorage } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function adapterWith(storage) {
  return seam.createStorageAdapter({ storage });
}

describe('storageAdapter：常量与全局池键（C-09、C-10；v0.3.0 全局化）', () => {
  let storage;
  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('常量与任务书一致（v0.3.0：NOTES_KEY、SCHEMA_VERSION 3、可导入 [1,2]）', () => {
    expect(seam.META_KEY).toBe('dsh-note:meta');
    expect(seam.NOTES_KEY).toBe('dsh-note:notes');
    expect(seam.SESSION_KEY_PREFIX).toBe('dsh-note:s:');
    expect(seam.SCHEMA_VERSION).toBe(3); // v0.3.0：2→3（AC-06 全局化）
    expect(seam.IMPORTABLE_LEGACY_VERSIONS).toEqual([1, 2]);
    expect(seam.CAPACITY_LIMIT_BYTES).toBe(4 * 1024 * 1024);
  });

  it('readMeta 建立元数据键并返回默认封套', async () => {
    const adapter = adapterWith(storage);
    const meta = await adapter.readMeta();
    expect(meta).toEqual({ schemaVersion: 3 });
    expect(storage.raw.has('dsh-note:meta')).toBe(true);
    expect(storage.writeCount).toBe(1);
  });

  it('putNote 写入全局共享池键（NOTES_KEY，无会话分区）', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', content: 'x', pinned: false, createdAt: 1, updatedAt: 2 });
    expect(storage.raw.has('dsh-note:notes')).toBe(true);
    expect(storage.raw.has('dsh-note:s:s1')).toBe(false); // 不再有会话分区键
    const stored = JSON.parse(storage.raw.get('dsh-note:notes'));
    expect(stored.notes).toHaveLength(1);
    expect(stored.notes[0].id).toBe('n1');
  });

  it('全局池：putNote 同 id 替换、异 id 追加（C-17）', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', content: 'one', pinned: false, createdAt: 1, updatedAt: 1 });
    await adapter.putNote({ id: 'n1', content: 'two', pinned: false, createdAt: 1, updatedAt: 2 });
    await adapter.putNote({ id: 'n2', content: 'three', pinned: false, createdAt: 1, updatedAt: 3 });
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(2);
    expect(notes.find((n) => n.id === 'n1').content).toBe('two');
  });

  it('deleteNote 删单条；replaceNotes 整池替换；clearNotes 移除键', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', content: 'one', pinned: false, createdAt: 1, updatedAt: 1 });
    await adapter.putNote({ id: 'n2', content: 'two', pinned: false, createdAt: 1, updatedAt: 2 });
    await adapter.deleteNote('n1');
    expect((await adapter.listNotes()).map((n) => n.id)).toEqual(['n2']);
    await adapter.replaceNotes([{ id: 'n9', content: 'nine', pinned: false, createdAt: 1, updatedAt: 9 }]);
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0].id).toBe('n9');
    await adapter.clearNotes();
    expect(storage.raw.has('dsh-note:notes')).toBe(false);
    expect(await adapter.listNotes()).toEqual([]);
  });

  it('writeNotes 整池写入；listNotes 缺键返回空表', async () => {
    const adapter = adapterWith(storage);
    expect(await adapter.listNotes()).toEqual([]); // 缺键
    await adapter.writeNotes([{ id: 'a', content: 'a', pinned: false, createdAt: 1, updatedAt: 1 }]);
    expect((await adapter.listNotes()).map((n) => n.id)).toEqual(['a']);
  });
});

describe('storageAdapter：会话分区→全局池迁移（v0.3.0，AC-06／D-30）', () => {
  it('旧 v2 分区迁移：并入 NOTES_KEY、删旧键、封套记 sourceVersion、去 sessionId', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":2}'],
      ['dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'a', sessionId: 's1', content: 'one', pinned: false, createdAt: 1, updatedAt: 1 }] })],
      ['dsh-note:s:s2', JSON.stringify({ notes: [{ id: 'b', sessionId: 's2', content: 'two', pinned: true, createdAt: 1, updatedAt: 2 }] })],
    ]);
    const adapter = adapterWith(storage);
    const meta = await adapter.readMeta();
    expect(meta).toEqual({ schemaVersion: 3, sourceVersion: 2 });
    // 旧分区键删除
    expect(storage.raw.has('dsh-note:s:s1')).toBe(false);
    expect(storage.raw.has('dsh-note:s:s2')).toBe(false);
    // 并入全局池、sessionId 丢弃
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(2);
    expect(notes.map((n) => n.id).sort()).toEqual(['a', 'b']);
    expect(notes.every((n) => !('sessionId' in n))).toBe(true);
    expect(notes.find((n) => n.id === 'b').pinned).toBe(true);
  });

  it('迁移同 id 冲突：取 updatedAt 较新者', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":2}'],
      ['dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'a', sessionId: 's1', content: 'old', pinned: false, createdAt: 1, updatedAt: 1 }] })],
      ['dsh-note:s:s2', JSON.stringify({ notes: [{ id: 'a', sessionId: 's2', content: 'new', pinned: false, createdAt: 1, updatedAt: 99 }] })],
    ]);
    const adapter = adapterWith(storage);
    await adapter.readMeta();
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0].content).toBe('new'); // updatedAt 99 胜
    expect(notes[0].updatedAt).toBe(99);
  });

  it('迁移并入既有全局池内容（同 id 取较新）', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":2}'],
      ['dsh-note:notes', JSON.stringify({ notes: [{ id: 'a', content: 'global-old', pinned: false, createdAt: 1, updatedAt: 5 }] })],
      ['dsh-note:s:s1', JSON.stringify({ notes: [{ id: 'a', sessionId: 's1', content: 'partition-new', pinned: false, createdAt: 1, updatedAt: 50 }] })],
    ]);
    const adapter = adapterWith(storage);
    await adapter.readMeta();
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0].content).toBe('partition-new'); // updatedAt 50 > 5
  });

  it('损坏分区：跳过笔记、仍删键', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":2}'],
      ['dsh-note:s:s1', 'not json'],
      ['dsh-note:s:s2', JSON.stringify({ notes: [{ id: 'b', sessionId: 's2', content: 'ok', pinned: false, createdAt: 1, updatedAt: 2 }] })],
    ]);
    const adapter = adapterWith(storage);
    await adapter.readMeta();
    expect(storage.raw.has('dsh-note:s:s1')).toBe(false); // 损坏键亦删
    expect(storage.raw.has('dsh-note:s:s2')).toBe(false);
    const notes = await adapter.listNotes();
    expect(notes.map((n) => n.id)).toEqual(['b']); // 仅健康分区并入
  });

  it('版本已为 3：不迁移、不写回、既有全局池不动', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":3}'],
      ['dsh-note:notes', JSON.stringify({ notes: [{ id: 'a', content: 'keep', pinned: false, createdAt: 1, updatedAt: 1 }] })],
    ]);
    const adapter = adapterWith(storage);
    const meta = await adapter.readMeta();
    expect(meta).toEqual({ schemaVersion: 3 });
    expect(storage.writeCount).toBe(0); // 无写回
    expect((await adapter.listNotes()).map((n) => n.id)).toEqual(['a']);
  });

  it('旧 v2 分区数据（含 sessionId 与 tags）迁移无损并入（AC-06／AC-04）', async () => {
    const storage = createMemoryStorage([
      ['dsh-note:meta', '{"schemaVersion":2}'],
      ['dsh-note:s:s1', JSON.stringify({
        notes: [{ id: 'n1', sessionId: 's1', content: 'keep me', tags: ['old'], pinned: false, createdAt: 1, updatedAt: 2 }],
      })],
    ]);
    const adapter = adapterWith(storage);
    await adapter.readMeta(); // 触发迁移
    const notes = await adapter.listNotes();
    expect(notes).toHaveLength(1);
    expect(notes[0].content).toBe('keep me');
    expect('tags' in notes[0]).toBe(false);
    expect('sessionId' in notes[0]).toBe(false);
  });
});

describe('storageAdapter：readMeta 条件写回与封套（HLD 5.4）', () => {
  it('当前版本（3）已存在：不写回（writeCount 0）', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"schemaVersion":3}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 3 });
    expect(storage.writeCount).toBe(0);
  });

  it('旧版 v1 封套：迁移写回并记录 sourceVersion', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"schemaVersion":1}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 3, sourceVersion: 1 });
    expect(storage.raw.get('dsh-note:meta')).toBe('{"schemaVersion":3,"sourceVersion":1}');
  });

  it('高版本封套（4）：写回并记录 sourceVersion', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"schemaVersion":4}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 3, sourceVersion: 4 });
    expect(storage.raw.get('dsh-note:meta')).toBe('{"schemaVersion":3,"sourceVersion":4}');
  });

  it('非法封套（无 schemaVersion）：写回默认', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"foo":1}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 3 });
    expect(storage.writeCount).toBe(1);
  });

  it('写回失败静默降级：不阻断读取路径', async () => {
    const storage = createMemoryStorage();
    storage.setFailWrites(true);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 3 });
  });

  it('全局池 JSON 损坏：抛 corrupt 原因', async () => {
    const storage = createMemoryStorage([['dsh-note:notes', 'not json']]);
    await expect(adapterWith(storage).listNotes()).rejects.toMatchObject({ reason: 'corrupt' });
  });

  it('元数据 JSON 损坏：抛 corrupt 原因', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{oops']]);
    await expect(adapterWith(storage).readMeta()).rejects.toMatchObject({ reason: 'corrupt' });
  });

  it('无存储可用：抛 unavailable 原因', async () => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true, writable: true });
    try {
      const adapter = seam.createStorageAdapter();
      await expect(adapter.readMeta()).rejects.toMatchObject({ reason: 'unavailable' });
    } finally {
      if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
      else delete globalThis.localStorage;
    }
  });

  it('存储读异常：抛 read-failed 原因', async () => {
    const errorStorage = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
      removeItem() { throw new Error('blocked'); },
    };
    const broken = seam.createStorageAdapter({ storage: errorStorage });
    await expect(broken.readMeta()).rejects.toMatchObject({ reason: 'read-failed' });
    await expect(
      broken.putNote({ id: 'n', content: '', pinned: false, createdAt: 1, updatedAt: 1 }),
    ).rejects.toMatchObject({ reason: 'read-failed' });
  });

  it('全局池结构非法（非对象/无数组）：抛 corrupt 原因', async () => {
    const storage = createMemoryStorage([['dsh-note:notes', '{"notes":"not-array"}']]);
    await expect(adapterWith(storage).listNotes()).rejects.toMatchObject({ reason: 'corrupt' });
  });
});

describe('storageAdapter：estimateBytes 容量守卫', () => {
  it('估算为 JSON 字符串长度×2（UTF-16 字节）', () => {
    const json = JSON.stringify({ a: 'ab' });
    expect(seam.estimateBytes({ a: 'ab' })).toBe(json.length * 2);
    expect(seam.estimateBytes(undefined)).toBe(0);
    expect(seam.estimateBytes(() => 'cyclic')).toBe(0); // 不可序列化 → 0
  });

  it('estimatePoolBytes 覆盖整池估算', () => {
    const storage = createMemoryStorage();
    const adapter = adapterWith(storage);
    const notes = [{ id: 'n1', content: 'hello', pinned: false, createdAt: 1, updatedAt: 1 }];
    expect(adapter.estimatePoolBytes(notes)).toBe(seam.estimateBytes({ notes }));
  });
});

describe('storageAdapter：normalizeNote 字段规范化（C-10；v0.3.0 去 sessionId）', () => {
  it('规范化字段集与默认值（旧 sessionId 与 tags 均静默丢弃）', () => {
    const normalized = seam.normalizeNote({
      id: 'n1',
      sessionId: 's1', // v0.3.0 丢弃（全局化，AC-06）
      content: 'x',
      tags: [' a ', 'a', '', 42], // v0.1.3 丢弃（AC-04）
      pinned: 'yes',
      createdAt: 'nope',
      updatedAt: 5,
    });
    expect(normalized).toEqual({
      id: 'n1',
      content: 'x',
      pinned: false, // 非 true 一律 false
      createdAt: expect.any(Number),
      updatedAt: 5,
    });
    expect('sessionId' in normalized).toBe(false);
    expect('tags' in normalized).toBe(false);
  });

  it('缺 id 或非法类型返回 null', () => {
    expect(seam.normalizeNote({ sessionId: 's1', content: 'x' })).toBeNull();
    expect(seam.normalizeNote(null)).toBeNull();
    expect(seam.normalizeNote('str')).toBeNull();
  });

  it('makeNoteId 为时间戳＋随机后缀且插件内唯一', () => {
    const ids = new Set();
    for (let i = 0; i < 200; i += 1) ids.add(seam.makeNoteId());
    expect(ids.size).toBe(200);
    for (const id of ids) expect(typeof id).toBe('string');
  });
});

describe('storageAdapter：设置键（v0.2.0；PREFS_KEY，C-09 经 AC-05 扩展）', () => {
  let storage;
  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('常量与任务书一致', () => {
    expect(seam.PREFS_KEY).toBe('dsh-note:prefs');
    expect(seam.DEFAULT_PREFS).toEqual({ language: 'auto', iconSize: 20, panelWidth: 380, panelHeight: 640 });
    expect(seam.ICON_SIZE_MIN).toBe(12);
    expect(seam.ICON_SIZE_MAX).toBe(256); // D-24：上限 28→256
    expect(seam.PANEL_WIDTH_MIN).toBe(320); // FR-020／D-30
    expect(seam.PANEL_WIDTH_MAX).toBe(1280);
    expect(seam.PANEL_HEIGHT_MIN).toBe(320);
    expect(seam.PANEL_HEIGHT_MAX).toBe(1280);
    expect(seam.LANGUAGE_OPTIONS).toEqual(['auto', 'zh', 'en']);
  });

  it('readPrefs 缺键返回 null', async () => {
    expect(await adapterWith(storage).readPrefs()).toBeNull();
  });

  it('writePrefs／readPrefs 往返（单键单 JSON，无封套）', async () => {
    const adapter = adapterWith(storage);
    await adapter.writePrefs({ language: 'zh', iconSize: 24 });
    expect(storage.raw.has(seam.PREFS_KEY)).toBe(true);
    expect(storage.raw.get(seam.PREFS_KEY)).not.toContain('schemaVersion');
    expect(await adapter.readPrefs()).toEqual({ language: 'zh', iconSize: 24 });
  });

  it('readPrefs 解析失败抛 corrupt', async () => {
    storage.raw.set(seam.PREFS_KEY, '{not json');
    await expect(adapterWith(storage).readPrefs()).rejects.toMatchObject({ reason: 'corrupt' });
  });

  it('readPrefs 非对象 JSON 抛 corrupt', async () => {
    storage.raw.set(seam.PREFS_KEY, '[1,2]');
    await expect(adapterWith(storage).readPrefs()).rejects.toMatchObject({ reason: 'corrupt' });
  });

  it('writePrefs 写入失败抛 write-failed', async () => {
    storage.setFailWrites(true);
    await expect(adapterWith(storage).writePrefs({ language: 'auto', iconSize: 20 }))
      .rejects.toMatchObject({ reason: 'write-failed' });
  });
});