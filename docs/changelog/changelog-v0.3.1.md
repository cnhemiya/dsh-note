# 变更日志：v0.3.1

- **发布日期**：2026-12-22
- **版本**：0.3.1（git tag v0.3.1，指向本变更日志登记提交）
- **上一基线**：0.3.0
- **状态**：已发版——docs-only（无插件代码变更）；无工作单元、无审查／验收环节，凭用户指示发版（D-15）

## 摘要

本版本仅含文档与开发期工具说明变更，插件运行行为与 0.3.0 完全一致：

1. scripts/downsample_image.py docstring 对账：补「开发期工具，依赖 Pillow（不进运行时依赖）」说明；首用记载按 D-27 与实际文件校准（v0.2.0 README 截图 853×936→480×527，仅 README 双语引用）；
2. 版本号升 0.3.1（package.json、package-lock.json、SPEC 基线行、README 双语徽章与 git tag 对账一致）。

## 变更

### 开发工具

- scripts/downsample_image.py 仅 docstring（代码零变更）：修正工作区误记「1265×1074→480×408」与「README／DETAIL 引用」（该次降采样未落盘，panel.png 自 v0.2.0 起为 480×527，DETAIL.md 无图片引用）。
- 脚本三路径冒烟复验通过：降采样＋`--out`（RGBA 保留）／不放大守卫／JPEG 转换（RGBA→RGB）。

### 用户文档与版本声明

- README.md／README.en.md 版本徽章 0.3.0→0.3.1；SPEC.md 当前基线行升 0.3.1（文档自检复验日期同步 2026-12-22）。
- package.json／package-lock.json 版本字段同步（同一提交，避免中间态门禁红）。

## 数据与兼容

- 无：插件代码、便签数据（schemaVersion 3）、设置键 `dsh-note:prefs`、导入导出格式均不变；无行为变更（AC 无新增）。downsample_image.py 为开发期脚本，不入 bundle。

## 质量与发版

- 门禁：`python3 scripts/doc_guard.py` 快检全 0；`--full` 负向夹具三项 PASS（2026-12-22 复验）。
- 测试复验：`npm test` 195 passed（pretest 先行构建）。
- 发版：docs 提交 7085d04（脚本 docstring）＋版本升级 fd81871（chore(release)）＋本变更日志登记提交；附注 tag v0.3.1 移动至指向本登记提交（tag 强推，经用户裁决）；main 与 tag 推送后 `git ls-remote` 直连核验。

## 明细指针

- 决策：D-27（docs/spec/decision-ledger.md）
- 规范：docs/spec/git-workflow.md
- 前序变更：docs/changelog/changelog-v0.3.0.md

# Changelog: v0.3.1 (English)

- **Release date**: 2026-12-22
- **Version**: 0.3.1 (git tag v0.3.1, points to this changelog registration commit)
- **Previous baseline**: 0.3.0
- **Status**: released — docs-only (no plugin code changes); no work unit, no review/acceptance stage; released on user instruction (D-15)

## Summary

Documentation-only release; plugin runtime behavior is identical to 0.3.0:

1. scripts/downsample_image.py docstring reconciled: added "dev-time tool, depends on Pillow (not a runtime dependency)"; first-use record calibrated against D-27 and the actual file (v0.2.0 README screenshot 853×936→480×527, referenced by README only);
2. Version bumped to 0.3.1 (package.json, package-lock.json, SPEC baseline line, README badges, and git tag — consistent).

## Changes

### Dev tooling

- scripts/downsample_image.py docstring only (zero code changes): fixed the stale working-tree record "1265×1074→480×408" and "README/DETAIL" claim (that downsampling never landed; panel.png has been 480×527 since v0.2.0; DETAIL.md embeds no image).
- Script re-verified via three-path smoke test: downsample + `--out` (alpha preserved) / no-upscale guard / JPEG conversion (RGBA→RGB).

### User documents and version claims

- README.md / README.en.md version badges 0.3.0→0.3.1; SPEC.md current-baseline line bumped to 0.3.1 (doc self-check date synced to 2026-12-22).
- package.json / package-lock.json version fields synced (same commit, avoiding a mid-state red gate).

## Data and compatibility

- None: plugin code, note data (schemaVersion 3), settings key `dsh-note:prefs`, and import/export formats all unchanged; no behavior change (no new AC). downsample_image.py is a dev-time script, not bundled.

## Quality and release

- Gate: `python3 scripts/doc_guard.py` quick check all zero; `--full` negative fixtures three PASS (re-verified 2026-12-22).
- Tests re-verified: `npm test` 195 passed (pretest builds first).
- Release: docs commit 7085d04 (script docstring) + version bump fd81871 (chore(release)) + this changelog registration commit; annotated tag v0.3.1 moved to this registration commit (tag force-pushed, on user ruling); main and tag pushed, verified via `git ls-remote`.

## Pointers

- Decisions: D-27 (docs/spec/decision-ledger.md)
- Specs: docs/spec/git-workflow.md
- Previous changelog: docs/changelog/changelog-v0.3.0.md