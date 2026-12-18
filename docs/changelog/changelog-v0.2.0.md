# 变更日志：v0.2.0

- **发布日期**：2026-12-18
- **版本**：0.2.0（git tag v0.2.0 候发布提交，D-15）
- **上一基线**：0.1.3
- **状态**：验收通过——实机复验通过（2026-12-18 用户确认），AC-05 已置「已接受」；发版（提交＋tag＋推送）候用户指示

## 摘要

本版本为用户可见的插件级偏好能力（裁决 D-20；行为变更 AC-05，已「已接受」；审查阶段修改 D-24／D-25）：

1. 管理面板新增选项区：语言设置（跟随系统／中文／英文）与图标大小设置（12–256px）；
2. 插件级语言覆盖：显式选择仅影响便签插件界面，不改 DSH 全局设置；
3. 设置浏览器级全局持久化（跨会话），不纳入 JSON 导出导入。

## 变更

### 面板选项区（AC-05）

- 面板 header 关闭钮旁新增设置图标按钮，点击进入／退出选项视图；选项视图开启时 Escape 先返回列表，再 Escape 关面板；面板关闭时选项视图重置。
- 语言设置：下拉列表三态（跟随系统／中文／英文，默认跟随系统＝随 DSH 全局语言设置）；显式选择为插件级覆盖，仅影响便签插件 UI 文案（入口／面板／快捷条）；切换即生效并持久化；宿主语言变化时跟随系统态实时联动（D-24：原三态单选改为下拉；D-25：标签与控件同行）。
- 图标大小设置：数字输入 12–256px 整数、默认 20（D-24：上限 28→256）；仅作用便签入口图标，入口按钮点击区随图标涨缩；非法值（非整数、越界）回落默认并内联提示（Q-12／D-21）；恢复默认按钮与该设置同行（D-24／D-25）。
- 设置变更即生效，经设置键 `dsh-note:prefs` 持久化（浏览器级全局、跨会话）；不纳入 JSON 导出导入（裁决 8a）。

## 数据与兼容

- **新增设置键 `dsh-note:prefs`**（C-09 经 AC-05 扩展）：JSON {language, iconSize}，无版本封套，读时规范化容错（非法字段回落默认；corrupt 不阻断面板）。
- 便签数据、封套（schemaVersion 2）与导入导出格式均不变；设置与便签实体无关联。
- 设置换浏览器或清缓存即丢，与便签丢失同性质（KL-01 并入设置边界；无导出路径，丢失后重设）。

## 质量与发版

- 测试：tests/ 11 套件 181 例（基线 149：新增 prefsStore 19、storageAdapter 设置键 6、选项区集成 7）；`npm test` 全绿。
- 门禁：`python3 scripts/doc_guard.py --full` 全 0。
- 审查：审查报告通过（T-025 首轮＋D-24／D-25 两轮修改复审通过）。
- 实机复验：2026-12-18 用户确认通过（选项区布局与交互、语言三态、图标大小边界、恢复默认、设置持久化、明暗主题）。
- 发版：版本升 0.2.0（package.json、SPEC 基线、git tag 三处一致）候用户指示执行（D-15）。

## 明细指针

- 用户文档：README.md ／ README.en.md ／ docs/DETAIL.md
- 需求与设计：docs/spec/archive/work/work-v0.2.0/（会议记录、任务列表 T-020～T-029、SRS、HLD、审查报告、验收报告）
- 规范体系：AC-05（behavior-changes.md，已接受）、C-09（behavior-contracts.md）、D-20／D-21／D-24／D-25（AGENTS.md）

# Changelog: v0.2.0 (English)

- **Release date**: 2026-12-18
- **Version**: 0.2.0 (git tag v0.2.0 pending release commit, D-15)
- **Previous baseline**: 0.1.3
- **Status**: acceptance passed — on-device re-verification confirmed (2026-12-18); AC-05 accepted; release (commit + tag + push) pending user instruction

## Summary

This version adds plugin-level preferences visible to users (decision D-20; behavior change AC-05, accepted; review-stage amendments D-24/D-25):

1. A new Options section in the notes panel: language (Follow system / Chinese / English) and icon size (12–256px);
2. Plugin-level language override: explicit choices affect only the notes plugin UI, never the DSH global setting;
3. Settings persist at browser level (global, cross-session) and are excluded from JSON export/import.

## Changes

### Panel options section (AC-05)

- A settings icon button next to the panel header close button opens/closes the options view; while the options view is open, Escape returns to the list view first, then closes the panel; the options view resets when the panel closes.
- Language: a three-state dropdown (Follow system / Chinese / English; default Follow system = the DSH global language setting); explicit choices are a plugin-level override affecting only the notes plugin UI (entry, panel, strip); changes apply and persist immediately; the Follow system state tracks host language changes in real time (D-24: from radio buttons to a dropdown; D-25: label and control on one row).
- Icon size: numeric input, 12–256px integers, default 20 (D-24: upper bound 28→256); applies only to the notes entry icon — the button's hit area grows and shrinks with the icon; invalid values (non-integer, out of range) fall back to the default with an inline hint (Q-12/D-21); the Restore defaults button sits on the same row (D-24/D-25).
- Changes apply immediately and persist via the settings key `dsh-note:prefs` (browser-level global, cross-session); excluded from JSON export/import (decision 8a).

## Data and compatibility

- **New settings key `dsh-note:prefs`** (C-09 extended via AC-05): JSON {language, iconSize}, no version envelope, normalized with fallbacks on read (corrupt does not block the panel).
- Note data, envelope (schemaVersion 2), and import/export formats unchanged; settings are unrelated to note entities.
- Settings are lost on browser change or cache clearing, same nature as note loss (KL-01 extended to cover settings; no export path — re-set after loss).

## Quality and release

- Tests: 11 suites, 181 cases (baseline 149: +19 prefsStore, +6 storageAdapter prefs keys, +7 options integration); `npm test` green.
- Gate: `python3 scripts/doc_guard.py --full` all zero.
- Review: passed (T-025 first round plus two review-stage amendment rounds D-24/D-25, re-reviewed).
- On-device re-verification: confirmed by the user on 2026-12-18 (options layout and interaction, language three states, icon size bounds, restore defaults, cross-session persistence, light/dark themes).
- Release: version bump to 0.2.0 (package.json, SPEC baseline, git tag — three-way consistency) pending user instruction (D-15).