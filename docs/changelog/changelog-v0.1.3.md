# 变更日志：v0.1.3

- **发布日期**：2026-12-18
- **版本**：0.1.3（git tag v0.1.3）
- **上一基线**：0.1.2
- **状态**：已交付并归档——验收报告「通过」，工作记录见 docs/spec/archive/work/work-v0.1.3/

## 摘要

本版本为用户可见的三项变更（裁决 D-17；行为变更 AC-03／AC-04，均已「已接受」）：

1. 便签入口移至输入框工具行右侧，改为无边框纯图标形态；
2. 标签功能整体移除（界面简化）；
3. 插件描述文案同步去除标签表述。

## 变更

### 入口移位与图标化（AC-03）

- 便签入口由输入卡片下方 dock 区（conversation.composer.dock）移至**输入框工具行右侧**（conversation.input.right，模型选择器之前，与权限选择器同一行）。
- 入口形态：**纯图标、无边框**；图标为 icon.svg 品牌字形（渲染 20px）；无障碍名称（aria-label）与 tooltip 保留（locale 键 entry.label）。
- 原 dock 入口整体移除；置顶快捷条（note-pinned-strip）保留在 dock 区不变。
- 行为差异（裁决接受）：activity 控件展开时工具行整排隐藏，入口随之隐藏，与模型选择器行为一致。

### 标签功能移除（AC-04）

- 便签实体不再含 tags 字段；标签增删操作、标签筛选、编辑区标签输入、列表行标签展示全部移除。
- 筛选维度保留：关键词搜索＋仅看置顶。
- 相关样式（.dn-tag-*）、文案键与常量（TAG_MAX_LENGTH）一并移除；插件描述文案（package.json 与 locale meta）同步去标签表述。

## 数据与兼容

- **SCHEMA_VERSION 1 → 2**。
- 旧存量数据：无需迁移提示，加载如常、内容无损；tags 字段静默丢弃，下次保存即清除。
- 旧版导出文件（schemaVersion 1、含 tags）：可正常导入，tags 字段忽略。
- 新导出：便签条目不含 tags。

## 质量与发版

- 测试：149 例（基线 148：移除 5 条标签用例，新增 6 条旧数据／v1 导入兼容与移除断言）；`npm test` 全绿。
- 审查：首轮通过（2 项低严重度当轮修复）；实机复验通过（2026-12-18，需求方确认）。
- 发版：git 三提交＋附注 tag v0.1.3，推送 origin/main。

## 明细指针

- 行为变更：docs/spec/behavior-changes.md（AC-03／AC-04）
- 决策记录：AGENTS.md 决策台账（D-17／D-18／D-19）
- 需求与设计：docs/spec/archive/work/work-v0.1.3/（SRS、HLD、验收报告）
- 用户文档：README.md ／ README.en.md ／ docs/DETAIL.md

---

# Changelog: v0.1.3 (English)

- **Release date**: 2026-12-18
- **Version**: 0.1.3 (git tag v0.1.3)
- **Previous baseline**: 0.1.2
- **Status**: delivered and archived — acceptance report passed; work records under docs/spec/archive/work/work-v0.1.3/

## Summary

Three user-visible changes in this version (decision D-17; behavioral changes AC-03 / AC-04, both accepted):

1. The notes entry moved to the right of the composer tool row and became a borderless, icon-only button.
2. The tag feature was removed entirely (UI simplification).
3. Plugin description copy updated to drop tag wording.

## Changes

### Entry relocation and iconification (AC-03)

- The notes entry moved from the dock below the input card (conversation.composer.dock) to the **right of the composer tool row** (conversation.input.right, before the model selector, on the same row as the permission selector).
- Entry form: **icon-only, borderless**; the icon is the icon.svg brand artwork (rendered at 20px); accessible name (aria-label) and tooltip retained (locale key entry.label).
- The former dock entry was removed; the pinned quick strip (note-pinned-strip) remains in the dock unchanged.
- Behavior difference (accepted): when the activity control expands, the tool row hides entirely and the entry hides with it — consistent with the model selector.

### Tag removal (AC-04)

- Notes no longer carry a tags field; tag add/remove, tag filter, editor tag input, and list-row tag display are all removed.
- Filter dimensions kept: keyword search + pinned only.
- Related styles (.dn-tag-*), locale keys, and the constant (TAG_MAX_LENGTH) removed; plugin description copy (package.json and locale meta) updated accordingly.

## Data and compatibility

- **SCHEMA_VERSION 1 → 2**.
- Existing data: loads as usual, content intact; tags fields are silently dropped and cleared on the next save.
- Older export files (schemaVersion 1, with tags): import normally; tags ignored.
- New exports: note entries carry no tags.

## Quality and release

- Tests: 149 cases (baseline 148: 5 tag cases removed, 6 legacy-data / v1-import compatibility and removal assertions added); `npm test` green.
- Review: passed (2 low-severity findings fixed in-round); on-device verification passed (2026-12-18, confirmed by the requester).
- Release: three commits + annotated tag v0.1.3, pushed to origin/main.

## Detail pointers

- Behavioral changes: docs/spec/behavior-changes.md (AC-03 / AC-04)
- Decisions: AGENTS.md decision ledger (D-17 / D-18 / D-19)
- Requirements and design: docs/spec/archive/work/work-v0.1.3/ (SRS, HLD, acceptance report)
- User docs: README.md / README.en.md / docs/DETAIL.md