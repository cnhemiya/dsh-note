# 变更日志：v0.3.0

- **版本**：0.3.0（git tag 候发版；package.json 与 package-lock.json 已升，2026-12-21）
- **上一基线**：0.2.1
- **状态**：验收通过（2026-12-21，T-037 收口；AC-06／AC-07／AC-08 已接受）；发版候用户指示（提交＋tag＋推送，D-15）

## 摘要

本版本两条主线＋三项结构改进：

1. **便签跨对话共享（全局化，AC-06）**：全部便签合并为单一全局共享池，跨对话可见可用；会话隔离退役（C-12，由 C-17 取代）；实体移除 sessionId；既有会话分区读取时自动迁移合并（SCHEMA_VERSION 2→3）；置顶快捷条展示全部置顶；L1 发送改为发送至当前对话。
2. **面板大小设置（AC-07）**：选项区新增面板宽度／高度设置（像素数字输入，320–1280px；宽固定、高为随内容收缩的上限，取代 72vh 封顶）；面板卡片尺寸由设置驱动；恢复默认一并重置。
3. 结构改进：client.js 拆分为 src/ 模块＋esbuild 构建（D-31，OPEN-01／KL-06 收口）；多语言字符串收敛至 locale/*.json 单一出处（D-32）；提示条时长按级别区分——成功类 2 秒、错误类 4 秒，时长参数入 src/config.js（D-33，AC-08）。

## 变更

### 行为变更（AC 两段式，均已接受）

- 全局化（AC-06）：全局共享池键 `dsh-note:notes`；实体字段 id／content／pinned／createdAt／updatedAt（无 sessionId）；旧分区迁移（同 id 取 updatedAt 较新者）并删除旧键；封套记 sourceVersion；旧版 v1／v2 导出文件导入兼容（tags／sessionId 忽略、内容无损）；新导出无 sessionId；快捷条与面板列表跨对话；发送目标当前对话。
- 面板大小（AC-07）：选项区面板宽度／高度数字输入（默认 380／640，范围 320–1280，非法值回落并内联提示）；面板卡片内联样式 prefs 驱动；设置键扩展 {language, iconSize, panelWidth, panelHeight}；恢复默认重置全部。
- 提示条时长按级别（AC-08）：成功／info 类 2 秒、错误类 4 秒（按级别）；手动关闭不变。

### 结构重构（无对外行为变更）

- client.js（2891 行）拆分为 src/ 12 模块（按九分段功能），esbuild 打包为同一模块表格式；react 经 dsh.client.external 外部化；`npm run build` 产出，`npm test` 经 pretest 先行构建（D-31／T-038）。
- 内联语言字典移出代码：locale/en.json＋locale/zh.json 为多语言字符串单一出处，src/locale.js 经 esbuild JSON 导入消费（剔除 meta）；双写镜像消解（D-32／T-039）。
- 提示条时长参数入 src/config.js（INFO_TOAST_MS／ERROR_TOAST_MS／toastDurationMs），与协议常量分立（D-33／T-040）。
- 无会话空态分支退役（T-034 审计修复，HLD 4.2：无活动会话时列表仍全局可见）；noSession 字典键退役。

### 规范文档

- 契约修订：C-09（全局池键＋prefs 扩展＋迁移来源）、C-10（实体去 sessionId）、C-11（导出版本 3、无 sessionId、旧 v2 可导入）、C-13（发送目标当前对话）；C-12 废止（D-30）；C-17 判据细化（D-34）。
- 登记收口：OPEN-01 已修（T-038）、KL-02／KL-06 关闭、TBD-11 关闭、R-06 消解。
- 决策台账自 AGENTS.md 迁出至 docs/spec/decision-ledger.md 独立分册（D-36）；AGENTS.md 仅留指针，SPEC 索引 D 行与分册地图改址登记。
- SPEC 基线升 0.3.0（中间态：git tag v0.3.0 候发版）。

## 数据与兼容

- 迁移：SCHEMA_VERSION 2→3；读取时存量会话分区（`dsh-note:s:<会话id>`）合并入全局池（同 id 取 updatedAt 较新者；并列保留既有），旧键删除；封套记 sourceVersion。
- 旧版 v1（含 tags）／v2（含 sessionId）导出文件可导入，相应字段静默丢弃、内容无损；新导出无 tags 与 sessionId。
- 设置键 `dsh-note:prefs` 扩展面板宽高；旧设置（仅 language／iconSize）读时规范化容错。

## 质量与发版

- 测试：11 套件 195 例，`npm test` 全绿（无 skip／xfail）；审查（T-035）通过，低严重度发现经 D-34 收口。
- 门禁：`python3 scripts/doc_guard.py --full`——除 version-mismatch（版本中间态，候发版 tag 消解）外全 0。
- 实机复验（T-036）：用户 2026-12-21 于 DSH Web GUI 核验通过（跨对话可见、发送当前对话、面板尺寸、迁移无损、明暗主题、提示条时长）。
- 发版：候用户指示——分组提交＋版本对账＋附注 tag v0.3.0＋推送（spec-workflows 第 5 节）。

## 指针

- 决策：D-29～D-36（docs/spec/decision-ledger.md）
- 行为变更：AC-06／AC-07／AC-08（docs/spec/behavior-changes.md，已接受）
- 工作记录：docs/spec/archive/work/work-v0.3.0/（会议记录、任务列表、SRS、HLD、审查报告、验收报告）
- 上一变更日志：docs/changelog/changelog-v0.2.1.md

---

# Changelog: v0.3.0

- **Version**: 0.3.0 (git tag pending release; package.json and package-lock.json bumped 2026-12-21)
- **Previous baseline**: 0.2.1
- **Status**: acceptance passed (2026-12-21, T-037 closure; AC-06/AC-07/AC-08 accepted); release pending user instruction (commit + tag + push, D-15)

## Summary

Two feature lines plus three structural improvements:

1. **Notes shared across conversations (globalization, AC-06)**: all notes merge into a single global pool, visible and usable from any conversation; session isolation retired (C-12, replaced by C-17); the sessionId field is removed; existing session partitions migrate on read (SCHEMA_VERSION 2→3); the pinned strip shows all pinned notes; L1 send targets the current conversation.
2. **Panel size settings (AC-07)**: the options area gains panel width/height settings (pixel numeric inputs, 320–1280px; width fixed, height a cap that shrinks with content, replacing the 72vh cap); the panel card is sized by settings; Restore defaults resets them.
3. Structural: client.js split into src/ modules with an esbuild build (D-31, closing OPEN-01/KL-06); multilingual strings converged to locale/*.json as the single source (D-32); toast durations split by level — 2s success, 4s error — with parameters in src/config.js (D-33, AC-08).

## Changes

### Behavior changes (two-stage AC, all accepted)

- Globalization (AC-06): global pool key `dsh-note:notes`; entity fields id/content/pinned/createdAt/updatedAt (no sessionId); partition migration on read (same id takes the newer updatedAt) with old keys deleted; envelope records sourceVersion; legacy v1/v2 export files import compatibly (tags/sessionId ignored, content lossless); new exports carry no sessionId; strip and panel list cross-conversation; send targets the current conversation.
- Panel size (AC-07): panel width/height numeric inputs in the options area (defaults 380/640, range 320–1280, invalid values fall back with an inline hint); the panel card is driven by settings via inline styles; the settings key extends to {language, iconSize, panelWidth, panelHeight}; Restore defaults resets everything.
- Toast durations by level (AC-08): 2s for success/info, 4s for error (by level); manual close unchanged.

### Structural refactors (no external behavior change)

- client.js (2891 lines) split into 12 src/ modules by the nine-segment feature map, bundled by esbuild into the same module-table format; react externalized via dsh.client.external; `npm run build` produces it and `npm test` builds first via pretest (D-31/T-038).
- Inline language dictionaries moved out of code: locale/en.json + locale/zh.json are the single source for multilingual strings, consumed by src/locale.js through esbuild JSON imports (meta stripped); the dual-write mirror is dissolved (D-32/T-039).
- Toast duration parameters moved to src/config.js (INFO_TOAST_MS/ERROR_TOAST_MS/toastDurationMs), separate from protocol constants (D-33/T-040).
- The no-session empty-state branch retired (T-034 audit fix, HLD 4.2: the list stays globally visible without an active session); noSession dictionary keys retired.

### Spec documents

- Contract revisions: C-09 (global pool key + prefs extension + migration source), C-10 (entity without sessionId), C-11 (export version 3, no sessionId, legacy v2 importable), C-13 (send targets the current conversation); C-12 retired (D-30); C-17 criterion refined (D-34).
- Ledger closure: OPEN-01 fixed (T-038), KL-02/KL-06 closed, TBD-11 closed, R-06 dissolved.
- The decision ledger moved out of AGENTS.md into the standalone volume docs/spec/decision-ledger.md (D-36); AGENTS.md keeps only pointers; the SPEC index D row and volume map were re-pointed.
- SPEC baseline bumped to 0.3.0 (intermediate state: git tag v0.3.0 pending release).

## Data and compatibility

- Migration: SCHEMA_VERSION 2→3; existing session partitions (`dsh-note:s:<sessionId>`) merge into the global pool on read (same id takes the newer updatedAt; ties keep the existing one), old keys deleted; the envelope records sourceVersion.
- Legacy v1 (with tags) / v2 (with sessionId) export files import with those fields silently dropped and content lossless; new exports carry neither.
- The settings key `dsh-note:prefs` extends with panel width/height; older settings (language/iconSize only) normalize tolerantly on read.

## Quality and release

- Tests: 11 suites, 195 cases, `npm test` green (no skip/xfail); review (T-035) passed, low-severity findings closed via D-34.
- Gate: `python3 scripts/doc_guard.py --full` — all zero except version-mismatch (intermediate version state, resolved by the release tag).
- On-device re-verification (T-036): user-verified on the DSH Web GUI on 2026-12-21 (cross-conversation visibility, send to current conversation, panel sizing, lossless migration, light/dark themes, toast durations).
- Release: pending user instruction — grouped commits + version reconciliation + annotated tag v0.3.0 + push (spec-workflows section 5).

## Pointers

- Decisions: D-29 through D-36 (docs/spec/decision-ledger.md)
- Behavior changes: AC-06/AC-07/AC-08 (docs/spec/behavior-changes.md, accepted)
- Work records: docs/spec/archive/work/work-v0.3.0/ (meeting minutes, task list, SRS, HLD, review report, acceptance report)
- Previous changelog: docs/changelog/changelog-v0.2.1.md