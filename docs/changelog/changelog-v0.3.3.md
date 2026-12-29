# 变更日志：v0.3.3

- **发布日期**：2026-12-29
- **版本**：0.3.3（git tag v0.3.3）
- **上一基线**：0.3.2
- **状态**：已发版——docs／清单-only（无插件代码变更）；用户指示（VERSION 纳入与 tag 命名修正：0.0.1 → v0.3.3）

## 摘要

1. 纳入 VERSION 文件（829603a 初纳 0.3.2；本版本同步升 0.3.3）；
2. 版本号升 0.3.3（package.json、package-lock.json、SPEC 基线行、README 双语徽章、VERSION 与 git tag 对账一致）；
3. 误打 tag 0.0.1 移除（本地与远端），改打 v0.3.3。

## 变更

### 清单与用户文档

- 新增 VERSION 文件（内容 `0.3.3`）；README.md／README.en.md 版本徽章 0.3.2→0.3.3。
- package.json／package-lock.json 版本字段同步；SPEC.md 当前基线行升 0.3.3。

## 数据与兼容

- 无：插件代码、便签数据（schemaVersion 3）、设置键、导入导出格式、engines.dsh（`^0.4.0-rc.1`）均不变；无行为变更（AC 无新增）；client.js 零 diff。

## 质量与发版

- 门禁：`python3 scripts/doc_guard.py --full` 全 0；`git describe --tags --exact-match` → v0.3.3。
- 发版：版本升级提交＋本变更日志登记提交；附注 tag v0.3.3；main 与 tag 推送后 `git ls-remote` 直连核验；tag 0.0.1 远端删除。

## 明细指针

- 决策：D-15（提交与发版凭据）；前序：changelog-v0.3.2.md（v0.3.2 宿主适配）

# Changelog: v0.3.3 (English)

- **Release date**: 2026-12-29
- **Version**: 0.3.3 (git tag v0.3.3)
- **Previous baseline**: 0.3.2
- **Status**: released — docs/manifest-only (no plugin code changes); on user instruction (VERSION file adoption and tag naming fix: 0.0.1 → v0.3.3)

## Summary

1. VERSION file adopted (829603a initially carried 0.3.2; bumped to 0.3.3 in this release);
2. Version bumped to 0.3.3 (package.json, package-lock.json, SPEC baseline line, README badges, VERSION, and git tag — consistent);
3. Misnamed tag 0.0.1 removed (local and remote); replaced by v0.3.3.

## Changes

### Manifest and user documents

- New VERSION file (contents `0.3.3`); README.md / README.en.md version badges 0.3.2→0.3.3.
- package.json / package-lock.json version fields synced; SPEC.md current-baseline line bumped to 0.3.3.

## Data and compatibility

- None: plugin code, note data (schemaVersion 3), settings key, import/export formats, and engines.dsh (`^0.4.0-rc.1`) all unchanged; no behavior change (no new AC); client.js zero diff.

## Quality and release

- Gate: `python3 scripts/doc_guard.py --full` all zero; `git describe --tags --exact-match` → v0.3.3.
- Release: version-bump commit + this changelog registration commit; annotated tag v0.3.3; main and tag pushed, verified via `git ls-remote`; tag 0.0.1 deleted on the remote.

## Pointers

- Decisions: D-15 (commit and release evidence); previous: changelog-v0.3.2.md (v0.3.2 host adaptation)