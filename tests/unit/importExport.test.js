// 单元测试：importExport（HLD 4.3；契约 C-11；FR-012、FR-013；v0.3.0 全局池无 sessionId／AC-06）。
import { describe, it, expect } from 'vitest';
import { createModuleInstance } from '../fixtures/clientHarness.js';

const seam = createModuleInstance().seam;

function note(id, overrides) {
  return {
    id,
    content: 'content',
    pinned: false,
    createdAt: 1,
    updatedAt: 10,
    ...overrides,
  };
}

describe('serializeExport：导出格式（C-11；v0.3.0 无 sessionId）', () => {
  it('含 schemaVersion、exportedAt 与 notes；顶层无 sessionId；条目无 tags 与 sessionId', () => {
    const notes = [note('a'), note('b')];
    const text = seam.serializeExport({ notes });
    const parsed = JSON.parse(text);
    expect(parsed.schemaVersion).toBe(3); // v0.3.0：2→3（AC-06）
    expect('sessionId' in parsed).toBe(false); // v0.3.0：顶层去 sessionId（全局化）
    expect(typeof parsed.exportedAt).toBe('number');
    expect(parsed.notes).toHaveLength(2);
    expect(parsed.notes.every((n) => !('tags' in n))).toBe(true);
    expect(parsed.notes.every((n) => !('sessionId' in n))).toBe(true);
  });

  it('缺省输入降级为空 notes（无 sessionId）', () => {
    const parsed = JSON.parse(seam.serializeExport({}));
    expect(parsed.notes).toEqual([]);
    expect('sessionId' in parsed).toBe(false);
  });
});

describe('parseImport：解析与失败原因', () => {
  it('导出再导入往返无损（C-11；新格式无 tags 与 sessionId）', () => {
    const notes = [
      note('a', { content: '保留', pinned: true }),
      note('b', { content: 'multi\nline', updatedAt: 99 }),
    ];
    const text = seam.serializeExport({ notes });
    const parsed = seam.parseImport(text);
    expect(parsed.ok).toBe(true);
    expect(parsed.notes).toEqual(notes);
    expect(parsed.notes.every((n) => !('tags' in n))).toBe(true);
    expect(parsed.notes.every((n) => !('sessionId' in n))).toBe(true);
  });

  it('非法 JSON：bad-json', () => {
    expect(seam.parseImport('{oops')).toEqual({ ok: false, reason: 'bad-json' });
    expect(seam.parseImport('')).toEqual({ ok: false, reason: 'bad-json' });
    expect(seam.parseImport('   ')).toEqual({ ok: false, reason: 'bad-json' });
    expect(seam.parseImport('[1,2]')).toEqual({ ok: false, reason: 'bad-json' }); // 数组根
    expect(seam.parseImport(null)).toEqual({ ok: false, reason: 'bad-json' });
  });

  it('缺版本或未来版本（4）：bad-version', () => {
    expect(seam.parseImport(JSON.stringify({ notes: [] }))).toEqual({ ok: false, reason: 'bad-version' });
    expect(seam.parseImport(JSON.stringify({ schemaVersion: 4, notes: [note('a')] }))).toEqual({ ok: false, reason: 'bad-version' });
  });

  it('当前版本（3）可导入', () => {
    const parsed = seam.parseImport(JSON.stringify({ schemaVersion: 3, notes: [note('a')] }));
    expect(parsed.ok).toBe(true);
  });

  it('旧版 v1 文件可导入：tags 与 sessionId 静默丢弃、内容无损（AC-04／Q-11）', () => {
    const text = JSON.stringify({
      schemaVersion: 1,
      sessionId: 'old',
      notes: [{ id: 'a', sessionId: 'old', content: 'legacy', tags: ['old-tag'], pinned: false, createdAt: 1, updatedAt: 2 }],
    });
    const parsed = seam.parseImport(text);
    expect(parsed.ok).toBe(true);
    expect(parsed.notes).toHaveLength(1);
    expect(parsed.notes[0].content).toBe('legacy');
    expect(parsed.notes[0].tags).toBeUndefined();
    expect(parsed.notes[0].sessionId).toBeUndefined(); // v0.3.0：sessionId 丢弃
  });

  it('旧版 v2 文件可导入：sessionId 静默丢弃、内容无损（AC-06）', () => {
    const text = JSON.stringify({
      schemaVersion: 2,
      sessionId: 'old',
      notes: [{ id: 'a', sessionId: 's-old', content: 'v2 note', pinned: true, createdAt: 1, updatedAt: 2 }],
    });
    const parsed = seam.parseImport(text);
    expect(parsed.ok).toBe(true);
    expect(parsed.notes).toHaveLength(1);
    expect(parsed.notes[0].content).toBe('v2 note');
    expect(parsed.notes[0].sessionId).toBeUndefined(); // v0.3.0：sessionId 丢弃
    expect(parsed.notes[0].pinned).toBe(true);
  });

  it('缺 notes 数组：no-notes', () => {
    expect(seam.parseImport(JSON.stringify({ schemaVersion: 1 }))).toEqual({ ok: false, reason: 'no-notes' });
  });

  it('notes 为空或全非法：empty', () => {
    expect(seam.parseImport(JSON.stringify({ schemaVersion: 1, notes: [] }))).toEqual({ ok: false, reason: 'empty' });
    expect(seam.parseImport(JSON.stringify({ schemaVersion: 1, notes: [null, 42] }))).toEqual({ ok: false, reason: 'empty' });
  });

  it('部分条目非法时仅丢弃非法项', () => {
    const parsed = seam.parseImport(JSON.stringify({
      schemaVersion: 2,
      notes: [note('a'), { id: 'b', sessionId: 's1', content: 'ok' }, null],
    }));
    expect(parsed.ok).toBe(true);
    expect(parsed.notes.map((n) => n.id)).toEqual(['a', 'b']);
  });
});

describe('planImport：冲突判定（同 id 且 updatedAt 不同；HLD 4.3 对齐）', () => {
  const existing = [note('a', { updatedAt: 10 }), note('b', { updatedAt: 20 })];

  it('同一数据：0 冲突（C-11 往返语义的用户预期）', () => {
    const plan = seam.planImport(existing, existing.map((n) => ({ ...n })));
    expect(plan).toEqual({ total: 2, conflictCount: 0, conflictIds: [] });
  });

  it('同 id 异 updatedAt：计冲突', () => {
    const plan = seam.planImport(existing, [note('a', { updatedAt: 99 }), note('c', { updatedAt: 5 })]);
    expect(plan.conflictCount).toBe(1);
    expect(plan.conflictIds).toEqual(['a']);
    expect(plan.total).toBe(2);
  });

  it('同 id 同 updatedAt：同一版本，不列冲突', () => {
    const plan = seam.planImport(existing, [note('a', { updatedAt: 10, content: 'changed-but-same-version' })]);
    expect(plan.conflictCount).toBe(0);
    expect(plan.conflictIds).toEqual([]);
  });

  it('导入文件内部重复 id：去重后计数（保留末条语义）', () => {
    const plan = seam.planImport([], [note('a', { content: 'first' }), note('a', { content: 'last' }), note('b')]);
    expect(plan.total).toBe(2);
    expect(plan.conflictCount).toBe(0);
  });

  it('非数组输入安全降级', () => {
    expect(seam.planImport(null, null)).toEqual({ total: 0, conflictCount: 0, conflictIds: [] });
  });
});

describe('applyImport：策略执行', () => {
  const existing = [note('a', { updatedAt: 10, content: 'local-a' }), note('b', { updatedAt: 20 })];
  const conflicting = note('a', { updatedAt: 99, content: 'imported-a' });

  it('覆盖策略：冲突项以导入件替换', () => {
    const result = seam.applyImport(existing, [conflicting], 'overwrite');
    expect(result.appliedCount).toBe(1);
    expect(result.skippedCount).toBe(0);
    const merged = result.notes.find((n) => n.id === 'a');
    expect(merged.content).toBe('imported-a');
    expect(merged.updatedAt).toBe(99);
    expect(result.notes.find((n) => n.id === 'b')).toBeTruthy();
  });

  it('跳过策略：冲突项保留本地', () => {
    const result = seam.applyImport(existing, [conflicting], 'skip');
    expect(result.appliedCount).toBe(0);
    expect(result.skippedCount).toBe(1);
    expect(result.notes.find((n) => n.id === 'a').content).toBe('local-a');
  });

  it('未知策略按覆盖处理', () => {
    const result = seam.applyImport(existing, [conflicting], 'whatever');
    expect(result.notes.find((n) => n.id === 'a').content).toBe('imported-a');
  });

  it('同版本幂等：两策略同效、计应用、不替换本地', () => {
    const sameVersion = note('a', { updatedAt: 10, content: 'local-a' });
    for (const strategy of ['overwrite', 'skip']) {
      const result = seam.applyImport(existing, [sameVersion], strategy);
      expect(result.appliedCount).toBe(1);
      expect(result.skippedCount).toBe(0);
      expect(result.notes.find((n) => n.id === 'a')).toEqual(existing[0]);
    }
  });

  it('新 id 正常合入', () => {
    const result = seam.applyImport(existing, [note('z', { updatedAt: 30 })], 'skip');
    expect(result.appliedCount).toBe(1);
    expect(result.notes).toHaveLength(3);
  });

  it('导入文件内部重复 id：保留末条、不重复计数', () => {
    const result = seam.applyImport([], [
      note('a', { content: 'first', updatedAt: 1 }),
      note('a', { content: 'last', updatedAt: 2 }),
    ], 'overwrite');
    expect(result.appliedCount).toBe(1);
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0].content).toBe('last');
    expect(result.notes[0].updatedAt).toBe(2);
  });

  it('混合场景：新 id＋冲突覆盖＋同版本幂等', () => {
    const incoming = [
      note('a', { updatedAt: 99, content: 'overwrite-me' }),
      note('b', { updatedAt: 20, content: 'same-version-b' }),
      note('z', { updatedAt: 5 }),
    ];
    const result = seam.applyImport(existing, incoming, 'overwrite');
    // a（冲突替换）＋ b（同版本幂等）＋ z（新合入）＝ 3 条应用
    expect(result.appliedCount).toBe(3);
    expect(result.notes).toHaveLength(3);
    expect(result.notes.find((n) => n.id === 'a').content).toBe('overwrite-me');
    expect(result.notes.find((n) => n.id === 'z')).toBeTruthy();
  });

  it('非数组输入安全降级', () => {
    const result = seam.applyImport(null, null, 'overwrite');
    expect(result).toEqual({ notes: [], appliedCount: 0, skippedCount: 0 });
  });
});