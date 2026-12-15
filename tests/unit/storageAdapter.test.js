// 单元测试：storageAdapter（HLD 5.4；契约 C-09、C-10）。
import { describe, it, expect, beforeEach } from 'vitest';
import { createModuleInstance, createMemoryStorage } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function adapterWith(storage) {
  return seam.createStorageAdapter({ storage });
}

describe('storageAdapter：键位与封套（C-09、C-10）', () => {
  let storage;
  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('常量与任务书一致', () => {
    expect(seam.META_KEY).toBe('dsh-note:meta');
    expect(seam.SESSION_KEY_PREFIX).toBe('dsh-note:s:');
    expect(seam.SCHEMA_VERSION).toBe(1);
    expect(seam.CAPACITY_LIMIT_BYTES).toBe(4 * 1024 * 1024);
  });

  it('readMeta 建立元数据键并返回默认封套', async () => {
    const adapter = adapterWith(storage);
    const meta = await adapter.readMeta();
    expect(meta).toEqual({ schemaVersion: 1 });
    expect(storage.raw.has('dsh-note:meta')).toBe(true);
    expect(storage.writeCount).toBe(1);
  });

  it('putNote 建立会话分区键（命名空间前缀）', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', sessionId: 's1', content: 'x', tags: [], pinned: false, createdAt: 1, updatedAt: 2 });
    expect(storage.raw.has('dsh-note:s:s1')).toBe(true);
    expect(storage.raw.has('dsh-note:s:s2')).toBe(false);
  });

  it('会话隔离：读写只访问指定会话分区（C-12）', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', sessionId: 's1', content: 'alpha', tags: ['x'], pinned: false, createdAt: 1, updatedAt: 2 });
    await adapter.putNote({ id: 'n2', sessionId: 's2', content: 'beta', tags: [], pinned: true, createdAt: 1, updatedAt: 3 });
    const s1 = await adapter.listNotes('s1');
    const s2 = await adapter.listNotes('s2');
    expect(s1).toHaveLength(1);
    expect(s1[0].id).toBe('n1');
    expect(s2).toHaveLength(1);
    expect(s2[0].id).toBe('n2');
    await adapter.deleteNote('s1', 'n1');
    expect(await adapter.listNotes('s1')).toHaveLength(0);
    expect(await adapter.listNotes('s2')).toHaveLength(1);
  });

  it('putNote 同 id 替换、异 id 追加', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', sessionId: 's1', content: 'one', tags: [], pinned: false, createdAt: 1, updatedAt: 1 });
    await adapter.putNote({ id: 'n1', sessionId: 's1', content: 'two', tags: [], pinned: false, createdAt: 1, updatedAt: 2 });
    await adapter.putNote({ id: 'n2', sessionId: 's1', content: 'three', tags: [], pinned: false, createdAt: 1, updatedAt: 3 });
    const notes = await adapter.listNotes('s1');
    expect(notes).toHaveLength(2);
    expect(notes.find((n) => n.id === 'n1').content).toBe('two');
  });

  it('replaceNotes 整分区替换；clearSession 移除分区键', async () => {
    const adapter = adapterWith(storage);
    await adapter.putNote({ id: 'n1', sessionId: 's1', content: 'one', tags: [], pinned: false, createdAt: 1, updatedAt: 1 });
    await adapter.putNote({ id: 'n2', sessionId: 's1', content: 'two', tags: [], pinned: false, createdAt: 1, updatedAt: 2 });
    await adapter.replaceNotes('s1', [{ id: 'n9', sessionId: 's1', content: 'nine', tags: [], pinned: false, createdAt: 1, updatedAt: 9 }]);
    const notes = await adapter.listNotes('s1');
    expect(notes).toHaveLength(1);
    expect(notes[0].id).toBe('n9');
    await adapter.clearSession('s1');
    expect(storage.raw.has('dsh-note:s:s1')).toBe(false);
    expect(await adapter.listNotes('s1')).toEqual([]);
  });
});

describe('storageAdapter：readMeta 条件写回与迁移', () => {
  it('版本 1 已存在：不写回（writeCount 0）', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"schemaVersion":1}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 1 });
    expect(storage.writeCount).toBe(0);
  });

  it('高版本封套：迁移写回并记录 sourceVersion', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"schemaVersion":2}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 1, sourceVersion: 2 });
    expect(storage.raw.get('dsh-note:meta')).toBe('{"schemaVersion":1,"sourceVersion":2}');
  });

  it('非法封套（无 schemaVersion）：写回默认', async () => {
    const storage = createMemoryStorage([['dsh-note:meta', '{"foo":1}']]);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 1 });
    expect(storage.writeCount).toBe(1);
  });

  it('写回失败静默降级：不阻断读取路径', async () => {
    const storage = createMemoryStorage();
    storage.setFailWrites(true);
    const meta = await adapterWith(storage).readMeta();
    expect(meta).toEqual({ schemaVersion: 1 });
  });

  it('分区 JSON 损坏：抛 corrupt 原因', async () => {
    const storage = createMemoryStorage([['dsh-note:s:s1', 'not json']]);
    const adapter = adapterWith(storage);
    await expect(adapter.listNotes('s1')).rejects.toMatchObject({ reason: 'corrupt' });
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
      broken.putNote({ id: 'n', sessionId: 's', content: '', tags: [], pinned: false, createdAt: 1, updatedAt: 1 }),
    ).rejects.toMatchObject({ reason: 'read-failed' });
  });

  it('分区结构非法（非对象/无数组）：抛 corrupt 原因', async () => {
    const storage = createMemoryStorage([['dsh-note:s:s1', '{"notes":"not-array"}']]);
    await expect(adapterWith(storage).listNotes('s1')).rejects.toMatchObject({ reason: 'corrupt' });
  });
});

describe('storageAdapter：estimateBytes 容量守卫', () => {
  it('估算为 JSON 字符串长度×2（UTF-16 字节）', () => {
    const json = JSON.stringify({ a: 'ab' });
    expect(seam.estimateBytes({ a: 'ab' })).toBe(json.length * 2);
    expect(seam.estimateBytes(undefined)).toBe(0);
    expect(seam.estimateBytes(() => 'cyclic')).toBe(0); // 不可序列化 → 0
  });

  it('estimateSessionBytes 覆盖整分区估算', () => {
    const storage = createMemoryStorage();
    const adapter = adapterWith(storage);
    const notes = [{ id: 'n1', sessionId: 's1', content: 'hello', tags: [], pinned: false, createdAt: 1, updatedAt: 1 }];
    expect(adapter.estimateSessionBytes(notes)).toBe(seam.estimateBytes({ notes }));
  });
});

describe('storageAdapter：normalizeNote 字段规范化（C-10）', () => {
  it('规范化字段集与默认值', () => {
    const normalized = seam.normalizeNote({
      id: 'n1',
      sessionId: 's1',
      content: 'x',
      tags: [' a ', 'a', '', 42, 'long'.padEnd(30, 'x')],
      pinned: 'yes',
      createdAt: 'nope',
      updatedAt: 5,
    });
    expect(normalized).toEqual({
      id: 'n1',
      sessionId: 's1',
      content: 'x',
      tags: ['a'], // 去空白、去重、剔除非字符串与超长
      pinned: false, // 非 true 一律 false
      createdAt: expect.any(Number),
      updatedAt: 5,
    });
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