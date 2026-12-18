# 变更日志：v0.2.1

- **发布日期**：2026-12-18
- **版本**：0.2.1（git tag v0.2.1）
- **上一基线**：0.2.0
- **状态**：已发版——docs-only（无插件代码变更）；无工作单元、无审查／验收环节，凭用户指示发版（D-15）

## 摘要

本版本仅含文档变更，插件运行行为与 0.2.0 完全一致：

1. 新增工作流程分册 docs/spec/spec-workflows.md（六流程固化，D-28）；
2. 该分册自 workflows.md 改名 spec-workflows.md（统一 spec- 前缀命名），引用指针同步改址；
3. 版本号升 0.2.1（package.json、package-lock.json、SPEC 基线行与 git tag 对账一致）。

## 变更

### 规范文档

- 新增 docs/spec/spec-workflows.md：项目开发文档流程、逐单元模板复制、审查阶段修改循环、归档收口、发版、复查文档审计六流程（D-28）。
- docs/spec/workflows.md → docs/spec/spec-workflows.md（git mv，历史保留）；AGENTS.md 台账依据列与文档导航、SPEC.md 分册地图共 3 处指针同步。
- SPEC.md 当前基线行升 0.2.1；AGENTS.md 项目概述补记 v0.2.1 发版；package-lock.json 版本字段同步（原滞留 0.1.0）。

### 用户文档

- README.md／README.en.md 版本徽章 0.2.0→0.2.1；docs/DETAIL.md 版本标注同步。

## 数据与兼容

- 无：插件代码、便签数据（schemaVersion 2）、设置键 dsh-note:prefs、导入导出格式均不变；无行为变更（AC 无新增）。

## 质量与发版

- 代码零变更；测试复验：tests/ 11 套件 181 例 `npm test` 全绿。
- 门禁：`python3 scripts/doc_guard.py --full` 全 0。
- 发版：版本升级与 SPEC 基线行同一提交（spec-workflows.md 第 5 节步骤 1）；附注 tag v0.2.1；main 与 tag 推送后 `git ls-remote` 直连核验。

## 明细指针

- 决策：D-28（AGENTS.md 决策台账）
- 规范：docs/spec/spec-workflows.md、docs/spec/git-workflow.md
- 前序变更：docs/changelog/changelog-v0.2.0.md

# Changelog: v0.2.1 (English)

- **Release date**: 2026-12-18
- **Version**: 0.2.1 (git tag v0.2.1)
- **Previous baseline**: 0.2.0
- **Status**: released — docs-only (no plugin code changes); no work unit, no review/acceptance stage; released on user instruction (D-15)

## Summary

Documentation-only release; plugin runtime behavior is identical to 0.2.0:

1. New workflow booklet docs/spec/spec-workflows.md (six fixed workflows, D-28);
2. Renamed from workflows.md to spec-workflows.md (unified spec- prefix); referencing pointers updated;
3. Version bumped to 0.2.1 (package.json, package-lock.json, SPEC baseline line, and git tag — consistent).

## Changes

### Spec documents

- Added docs/spec/spec-workflows.md: project development document flow, per-unit template copy, review-stage amendment loop, archive closure, release, and re-audit workflows (D-28).
- docs/spec/workflows.md → docs/spec/spec-workflows.md (git mv, history preserved); 3 pointers updated (AGENTS.md ledger basis and navigation, SPEC.md booklet map).
- SPEC.md current-baseline line bumped to 0.2.1; AGENTS.md overview records the v0.2.1 release; package-lock.json version fields synced (stale at 0.1.0).

### User documents

- README.md / README.en.md version badges 0.2.0→0.2.1; docs/DETAIL.md version note synced.

## Data and compatibility

- None: plugin code, note data (schemaVersion 2), settings key `dsh-note:prefs`, and import/export formats all unchanged; no behavior change (no new AC).

## Quality and release

- Zero code changes; tests re-verified: 11 suites, 181 cases, `npm test` green.
- Gate: `python3 scripts/doc_guard.py --full` all zero.
- Release: version bump and SPEC baseline line in the same commit (spec-workflows.md section 5 step 1); annotated tag v0.2.1; main and tag pushed, verified via `git ls-remote`.

## Pointers

- Decisions: D-28 (AGENTS.md decision ledger)
- Specs: docs/spec/spec-workflows.md, docs/spec/git-workflow.md
- Previous changelog: docs/changelog/changelog-v0.2.0.md
