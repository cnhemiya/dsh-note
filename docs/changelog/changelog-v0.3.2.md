# 变更日志：v0.3.2

- **发布日期**：2026-12-29
- **版本**：0.3.2（git tag v0.3.2，指向本发版序列末位提交）
- **上一基线**：0.3.1
- **状态**：已发版——宿主适配（DSH 0.4.0-rc.1），无对外行为变更；工作单元 work-v0.3.2（T-041～T-046）验收通过并归档（D-40）；双独立审查通过（T-045）

## 摘要

本版本为宿主适配版：运行环境升级至 DSH 0.4.0-rc.1 后，插件因 `engines.dsh: ^0.3.0-rc.2` 过期声明被拒绝加载；本版本修正声明使其恢复运行。插件功能与 0.3.1 完全一致：

1. 宿主适配：`engines.dsh` 升 `^0.4.0-rc.1`（唯一阻断点；三槽位、标准 props、InputActions 契约、locale 服务、主题令牌、模块表产物形态、patch 形态逐项以 0.4.0-rc.1 实测核验兼容，src/ 零改动）；
2. 用户文档同步：README 双语 DSH 徽章（≥0.3.0-rc.2→≥0.4.0-rc.1）与前提行；
3. 版本号升 0.3.2（package.json、package-lock.json、SPEC 基线行、README 双语徽章与 git tag 对账一致）。

## 变更

### 宿主适配

- package.json `engines.dsh` `^0.3.0-rc.2`→`^0.4.0-rc.1`（下界取运行版本原样含预发布后缀，D-38）；package-lock.json 根条目 engines 同步（`npm install --package-lock-only`，双审查发现项，当轮修复）。
- 核验凭据（双独立审查甲／乙各自独立复核，见归档审查报告）：三槽位（conversation.input.right／conversation.composer.dock／shell.overlay）存在且注册规格不变；note-entry／note-pinned-strip／note-panel occupants active；InputActions.captureInsertion／insertText 契约不变；locale register／bind 签名不变；--dsw-alias-* 令牌全部在场；升级指南 v0.3.0-rc.2→v0.4.0-alpha.3 无一项触及插件使用面。

### 用户文档与版本声明

- README.md／README.en.md：DSH 徽章与前提行升 ^0.4.0-rc.1；版本徽章 0.3.1→0.3.2。
- SPEC.md 当前基线行：运行环境 DSH 0.4.0-rc.1（2026-12-29 复验）；版本/tag 升 0.3.2。

### 规范体系与工作记录

- 决策台账：D-38（宿主适配）、D-39（工作单元目录命名规约 `work-v<T>`，登记于 SPEC 维护规约）、D-40（归档收口）。
- SPEC 索引 T／R／A 行补登 v0.3.2 指针（T-041～T-046、R-21、A-08）。
- 工作记录归档 docs/spec/archive/work/work-v0.3.2/：会议记录、任务列表、SRS、HLD、审查报告（含双独立审查合并对账与附录甲／乙全文）、验收报告；SRS 与验收报告附 D-11 路径批注。

## 数据与兼容

- 无：插件代码、便签数据（schemaVersion 3）、设置键 `dsh-note:prefs`、导入导出格式、槽位与发送路径均不变；无行为变更（AC 无新增）。client.js 零 diff（src/ 未变，构建确定性）。

## 质量与发版

- 门禁：`python3 scripts/doc_guard.py` 快检与 `--full` 全 0（14 负向夹具 PASS；2026-12-29 复查文档审计复验）。
- 测试：`npm test` 195 passed（pretest 先行构建）。
- 审查：双独立审查（审查师甲／乙并行、互不可见）均「通过」；9 项低严重度发现合并对账，5 项当轮修正、4 项候收口消解。
- 实机：T-044 三槽位注册 active（cordis_inspect）＋用户 GUI 功能复验通过（2026-12-29，含发送至当前对话）。
- 发版：feat 78d6b6b（宿主适配）＋docs(spec) ed2fb4b（规范登记）＋版本升级 215808e（chore(release)）＋本变更日志登记提交＋工作记录归档提交（D-40）；附注 tag v0.3.2；main 与 tag 推送后 `git ls-remote` 直连核验。

## 明细指针

- 决策：D-38／D-39／D-40（docs/spec/decision-ledger.md）
- 工作记录：docs/spec/archive/work/work-v0.3.2/（验收报告.md「通过」）
- 前序变更：docs/changelog/changelog-v0.3.1.md

# Changelog: v0.3.2 (English)

- **Release date**: 2026-12-29
- **Version**: 0.3.2 (git tag v0.3.2, points to the last commit of this release sequence)
- **Previous baseline**: 0.3.1
- **Status**: released — host adaptation (DSH 0.4.0-rc.1), no behavior change; work unit work-v0.3.2 (T-041~T-046) accepted and archived (D-40); dual independent review passed (T-045)

## Summary

Host-adaptation release: after the runtime moved to DSH 0.4.0-rc.1, the plugin was refused at load by its stale `engines.dsh: ^0.3.0-rc.2` declaration; this release corrects the declaration and restores normal operation. Plugin functionality is identical to 0.3.1:

1. Host adaptation: `engines.dsh` raised to `^0.4.0-rc.1` (the sole blocker; slots, standard props, the InputActions contract, the locale service, theme tokens, the module-table artifact form, and the patch form were each verified compatible against 0.4.0-rc.1 — zero src/ changes);
2. User documentation sync: README (both languages) DSH badge (≥0.3.0-rc.2→≥0.4.0-rc.1) and prerequisite line;
3. Version bumped to 0.3.2 (package.json, package-lock.json, SPEC baseline line, README badges, and git tag — consistent).

## Changes

### Host adaptation

- package.json `engines.dsh` `^0.3.0-rc.2`→`^0.4.0-rc.1` (lower bound copied verbatim with the prerelease suffix, D-38); package-lock.json root-entry engines synced (`npm install --package-lock-only`; a dual-review finding, fixed in the same round).
- Evidence (each independently re-verified by reviewers A and B — see the archived review report): the three slots (conversation.input.right / conversation.composer.dock / shell.overlay) exist with unchanged registration specs; note-entry / note-pinned-strip / note-panel occupants active; InputActions.captureInsertion / insertText unchanged; locale register / bind signatures unchanged; all `--dsw-alias-*` tokens present; no upgrade-guide item from v0.3.0-rc.2 through v0.4.0-alpha.3 touches any surface the plugin uses.

### User documents and version claims

- README.md / README.en.md: DSH badge and prerequisite line raised to ^0.4.0-rc.1; version badges 0.3.1→0.3.2.
- SPEC.md current-baseline line: runtime DSH 0.4.0-rc.1 (re-verified 2026-12-29); version/tag bumped to 0.3.2.

### Spec system and work records

- Decision ledger: D-38 (host adaptation), D-39 (work-unit directory naming convention `work-v<T>`, registered in the SPEC maintenance rules), D-40 (archive closure).
- SPEC index T/R/A rows registered with v0.3.2 pointers (T-041~T-046, R-21, A-08).
- Work records archived to docs/spec/archive/work/work-v0.3.2/: meeting minutes, task list, SRS, HLD, review report (with the dual-review merged reconciliation and full appendices A/B), acceptance report; D-11 path annotations on the SRS and acceptance report.

## Data and compatibility

- None: plugin code, note data (schemaVersion 3), the settings key `dsh-note:prefs`, import/export formats, slots, and the send path are all unchanged; no behavior change (no new AC). client.js zero diff (src/ untouched; build determinism).

## Quality and release

- Gate: `python3 scripts/doc_guard.py` quick check and `--full` all zero (14 negative fixtures PASS; re-verified in the 2026-12-29 documentation audit).
- Tests: `npm test` 195 passed (pretest builds first).
- Review: dual independent review (reviewers A and B, in parallel, mutually unaware) — both "passed"; 9 low-severity findings merged and reconciled, 5 fixed in-round, 4 deferred to closure.
- Live verification: T-044 three-slot registration active (cordis_inspect) + user GUI functional re-verification passed (2026-12-29, including send-to-conversation).
- Release: feat 78d6b6b (host adaptation) + docs(spec) ed2fb4b (spec registration) + version bump 215808e (chore(release)) + this changelog registration commit + work-records archive commit (D-40); annotated tag v0.3.2; main and tag pushed, verified via `git ls-remote`.

## Pointers

- Decisions: D-38 / D-39 / D-40 (docs/spec/decision-ledger.md)
- Work records: docs/spec/archive/work/work-v0.3.2/ (acceptance report "passed")
- Previous changelog: docs/changelog/changelog-v0.3.1.md