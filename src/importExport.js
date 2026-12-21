/**
 * 分段 4：importExport（领域模块层；FR-012、FR-013；T-038 拆分）。
 * 导出序列化、导入解析、导入预览与策略合入。
 * v0.3.0（AC-06／C-17）：导出不再含 sessionId（全局化）；旧版 v1／v2 文件可导入，
 * 其 tags／sessionId 字段经规范化静默丢弃。
 */
import { SCHEMA_VERSION, IMPORTABLE_LEGACY_VERSIONS } from './constants.js';
import { normalizeNote } from './storageAdapter.js';

/**
 * 导出序列化（契约 C-11）：含 schemaVersion 的 plain JSON 文本。
 * v0.3.0（AC-06／C-17）：导出不再含 sessionId（全局化）；{schemaVersion, exportedAt, notes}。
 * @param {object} options - {notes}。
 * @returns {string} JSON 文本。
 */
export function serializeExport(options) {
  const spec = options && typeof options === 'object' ? options : {};
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: Date.now(),
      notes: Array.isArray(spec.notes) ? spec.notes : [],
    },
    null,
    2,
  );
}

/**
 * 导入解析：格式异常带原因（FR-013）。
 * @param {string} text - 文件文本。
 * @returns {{ok: true, notes: object[]}|{ok: false, reason: string}} 解析结果。
 *   reason：bad-json／bad-version／no-notes／empty。
 */
export function parseImport(text) {
  if (typeof text !== 'string' || text.trim().length === 0) return { ok: false, reason: 'bad-json' };
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (_error) {
    return { ok: false, reason: 'bad-json' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, reason: 'bad-json' };
  // v0.1.3（AC-04／Q-11）：旧版 v1 文件可导入，其 tags 字段经规范化静默丢弃。
  // v0.3.0（AC-06）：旧版 v2 文件可导入，其 sessionId 字段经规范化静默丢弃。
  if (parsed.schemaVersion !== SCHEMA_VERSION
    && !IMPORTABLE_LEGACY_VERSIONS.includes(parsed.schemaVersion)) {
    return { ok: false, reason: 'bad-version' };
  }
  if (!Array.isArray(parsed.notes)) return { ok: false, reason: 'no-notes' };
  const notes = [];
  for (const item of parsed.notes) {
    const normalized = normalizeNote(item);
    if (normalized) notes.push(normalized);
  }
  if (notes.length === 0) return { ok: false, reason: 'empty' };
  return { ok: true, notes };
}

/**
 * 导入预览：数量与冲突（HLD 4.3 对齐：同 id 且 updatedAt 不同才算冲突；
 * 同 id 同 updatedAt 视为同一版本，幂等，不列入冲突）。
 * 导入文件内部先按 id 去重（保留末条）再计数。
 * @param {object[]} existingNotes - 现有便签。
 * @param {object[]} importedNotes - 导入便签。
 * @returns {{total: number, conflictCount: number, conflictIds: string[]}} 预览。
 */
export function planImport(existingNotes, importedNotes) {
  const existing = Array.isArray(existingNotes) ? existingNotes : [];
  const incoming = Array.isArray(importedNotes) ? importedNotes : [];
  const existingById = new Map();
  for (const note of existing) existingById.set(note.id, note);
  // 导入文件内部重复 id：保留末条（后写覆盖先写）。
  const deduped = new Map();
  for (const note of incoming) deduped.set(note.id, note);
  const conflictIds = [];
  for (const note of deduped.values()) {
    const existingNote = existingById.get(note.id);
    if (existingNote !== undefined && existingNote.updatedAt !== note.updatedAt) {
      conflictIds.push(note.id);
    }
  }
  return { total: deduped.size, conflictCount: conflictIds.length, conflictIds };
}

/**
 * 导入策略执行（FR-013）：冲突判定为「同 id 且 updatedAt 不同」（HLD 4.3）。
 * 同 id 同 updatedAt 视为同一版本：幂等合入（不替换、不计冲突，两策略同效）。
 * 覆盖策略对冲突项以导入件替换；跳过策略保留本地。
 * 导入文件内部先按 id 去重（保留末条）再执行策略。
 * @param {object[]} existingNotes - 现有便签。
 * @param {object[]} importedNotes - 导入便签。
 * @param {'overwrite'|'skip'} strategy - 冲突策略。
 * @returns {{notes: object[], appliedCount: number, skippedCount: number}} 结果。
 */
export function applyImport(existingNotes, importedNotes, strategy) {
  const existing = Array.isArray(existingNotes) ? existingNotes : [];
  const incoming = Array.isArray(importedNotes) ? importedNotes : [];
  const merge = strategy === 'skip' ? 'skip' : 'overwrite';
  // 导入文件内部重复 id：保留末条（后写覆盖先写）。
  const deduped = new Map();
  for (const note of incoming) deduped.set(note.id, note);
  const byId = new Map();
  for (const note of existing) byId.set(note.id, note);
  let appliedCount = 0;
  let skippedCount = 0;
  for (const note of deduped.values()) {
    const existingNote = byId.get(note.id);
    if (existingNote === undefined) {
      byId.set(note.id, note);
      appliedCount += 1;
      continue;
    }
    if (existingNote.updatedAt === note.updatedAt) {
      // 同一版本：幂等，不替换本地也不计冲突；计入应用（无变化合入）。
      appliedCount += 1;
      continue;
    }
    // 冲突（同 id 不同 updatedAt）：覆盖以导入件替换，跳过保留本地。
    if (merge === 'overwrite') {
      byId.set(note.id, note);
      appliedCount += 1;
    } else {
      skippedCount += 1;
    }
  }
  return { notes: Array.from(byId.values()), appliedCount, skippedCount };
}