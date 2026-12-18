// 单元测试：searchFilter 纯函数（HLD 4.3；FR-006、FR-009、FR-010；FR-011 标签随 v0.1.3／AC-04 移除）。
import { describe, it, expect } from 'vitest';
import { createModuleInstance } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function note(id, overrides) {
  return {
    id,
    sessionId: 's1',
    content: 'content',
    pinned: false,
    createdAt: 1,
    updatedAt: 10,
    ...overrides,
  };
}

describe('filterSortNotes：关键词匹配', () => {
  it('大小写不敏感匹配 content', () => {
    const notes = [
      note('a', { content: 'Hello World' }),
      note('b', { content: 'goodbye' }),
    ];
    const result = seam.filterSortNotes(notes, { keyword: 'HELLO' });
    expect(result.map((n) => n.id)).toEqual(['a']);
  });

  it('关键词为空或纯空白：不过滤', () => {
    const notes = [note('a'), note('b')];
    expect(seam.filterSortNotes(notes, { keyword: '' })).toHaveLength(2);
    expect(seam.filterSortNotes(notes, { keyword: '   ' })).toHaveLength(2);
    expect(seam.filterSortNotes(notes, {})).toHaveLength(2);
  });

  it('非数组输入返回空列表', () => {
    expect(seam.filterSortNotes(null)).toEqual([]);
    expect(seam.filterSortNotes(undefined, { keyword: 'x' })).toEqual([]);
  });
});

describe('filterSortNotes：置顶筛选（标签筛选随 AC-04 移除）', () => {
  const notes = [
    note('a', { content: 'hello work' }),
    note('b', { pinned: true, content: 'hello home' }),
    note('c', { content: 'hello other' }),
  ];

  it('仅看置顶', () => {
    expect(seam.filterSortNotes(notes, { pinnedOnly: true }).map((n) => n.id)).toEqual(['b']);
  });

  it('关键词＋置顶组合生效', () => {
    expect(seam.filterSortNotes(notes, { keyword: 'home', pinnedOnly: true }).map((n) => n.id)).toEqual(['b']);
    // keyword 'work' 命中 a 的内容、置顶命中 b——交集为空。
    expect(seam.filterSortNotes(notes, { keyword: 'work', pinnedOnly: true })).toEqual([]);
  });

  it('旧 tag 参数不再过滤（AC-04）', () => {
    const withTags = [note('a', { tags: ['work'] }), note('b', { tags: ['home'] })];
    expect(seam.filterSortNotes(withTags, { tag: 'home' })).toHaveLength(2);
  });
});

describe('filterSortNotes：排序', () => {
  it('置顶恒顶，组内按 updatedAt 倒序', () => {
    const notes = [
      note('old-pinned', { pinned: true, updatedAt: 5 }),
      note('new-pinned', { pinned: true, updatedAt: 20 }),
      note('old-unpinned', { updatedAt: 3 }),
      note('new-unpinned', { updatedAt: 15 }),
    ];
    const ids = seam.filterSortNotes(notes).map((n) => n.id);
    expect(ids).toEqual(['new-pinned', 'old-pinned', 'new-unpinned', 'old-unpinned']);
  });

  it('updatedAt 相同按 createdAt 倒序兜底', () => {
    const notes = [
      note('a', { updatedAt: 10, createdAt: 1 }),
      note('b', { updatedAt: 10, createdAt: 5 }),
    ];
    expect(seam.filterSortNotes(notes).map((n) => n.id)).toEqual(['b', 'a']);
  });

  it('不变更输入数组（返回新列表）', () => {
    const notes = [note('a'), note('b', { pinned: true })];
    const result = seam.filterSortNotes(notes);
    expect(result).not.toBe(notes);
    expect(notes.map((n) => n.id)).toEqual(['a', 'b']);
  });
});

it('allTagsOf 已移除（AC-04）', () => {
  expect(seam.allTagsOf).toBeUndefined();
});

describe('pinnedNotesOf：置顶子集', () => {
  it('过滤置顶并按 updatedAt 倒序', () => {
    const notes = [
      note('a', { pinned: true, updatedAt: 5 }),
      note('b', { pinned: false, updatedAt: 100 }),
      note('c', { pinned: true, updatedAt: 20 }),
    ];
    expect(seam.pinnedNotesOf(notes).map((n) => n.id)).toEqual(['c', 'a']);
  });

  it('非数组输入返回空集', () => {
    expect(seam.pinnedNotesOf(undefined)).toEqual([]);
  });
});
