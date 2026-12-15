# dsh-note

DeepSeek Harness（DSH）便签插件：在会话内记录纯文本便签，并把内容发送到当前对话供 AI 使用。客户端 UI 插件，纯前端，无宿主侧业务代码（约束 C-01）。

**状态**：v0.1.0 验收通过（2026-12-16，见[验收报告](docs/spec/archive/work/work-v0.1.0/验收报告.md)）；已链接式安装于 web profile，实机验证通过。

## 功能

| 功能 | 行为 | 需求 |
| --- | --- | --- |
| dock 入口与置顶快捷条 | 会话输入区 dock 呈现便签入口；置顶便签常驻快捷条，点击打开，旁侧备发送入口 | FR-001、FR-007、FR-008 |
| 浮层管理面板 | 承载列表、搜索筛选、编辑区与导入导出；经 dock 入口开合，Escape 关闭 | FR-002 |
| 便签增删改查与列表 | 新建；编辑（500ms 防抖自动保存、未保存指示、切换/收起先落盘、空便签关闭弃用）；删除（轻确认对话框）；列表按更新时间倒序、置顶恒顶；空态与错误态引导 | FR-003～FR-006 |
| 搜索、筛选与标签 | 关键词大小写不敏感搜索（输入防抖）；标签与置顶状态组合筛选；扁平标签增删 | FR-009～FR-011 |
| 导入导出 | 当前会话便签导出 JSON（全量或所选）；导入预览数量与冲突明细（同 id 且版本不同），按覆盖或跳过执行 | FR-012、FR-013 |
| 发送到对话 | 便签纯文本插入当前会话输入区，不自动提交；编辑区发送以当前草稿为准（所见即所得），行与快捷条发送已保存内容 | FR-014 |

## 安装

前提：DSH 0.3.0-rc.2 或兼容版本（engines.dsh 下界 ^0.3.0-rc.2，契约 C-15）。

- 途径一：经 plugin_manager 的 install_bundle 安装本目录（target 为绝对路径，需批准）。
- 途径二：在 DSH Web GUI 的 Plugins > Add plugin 安装本地目录。

安装后在插件管理器中启用；标题、描述、图标与详情文档分别来自语言包 meta 与 docs/DETAIL.md。

## 使用

1. 会话输入区下方 dock 出现「便签」入口，点击打开管理面板。
2. 新建便签输入内容——500ms 后自动保存，保存钮在防抖窗口内显示未保存指示；切换便签或收起编辑区会先落盘；弃用的空便签在关闭时自动清理。
3. 删除先经轻确认对话框；确认删除，取消、Escape 或点击遮罩保留并归还焦点。
4. 置顶使便签恒在列表顶部并出现在 dock 快捷条；点击快捷条条目打开该便签，旁侧按钮直接发送到对话。
5. 按关键词搜索；按标签与置顶状态组合筛选；标签在编辑区增删。
6. 操作区导出当前会话便签（全量或所选）为 JSON；导入先预览数量与冲突明细，再选择覆盖或跳过。
7. 「发送到对话」把便签内容插入当前会话输入区（不自动提交），由你随后发送；编辑区发送以当前草稿为准（所见即所得）。

## 数据与存储

- 浏览器本地存储（localStorage），按会话分区：元数据键 `dsh-note:meta`，会话分区键 `dsh-note:s:<会话id>`（契约 C-09）。
- 便签字段：id、sessionId、content、tags、pinned、createdAt、updatedAt（契约 C-10）。
- 数据不离开浏览器，无网络与埋点（NFR-004）；换浏览器或清缓存即丢失（KL-01）——建议定期 JSON 导出备份。

## 已知限制

详见 [docs/spec/known-limitations.md](docs/spec/known-limitations.md)（KL-01～KL-08）。要点：

- 换浏览器或清缓存丢数据；会话内独立，不跨会话共享（KL-01、KL-02）。
- AI 联动仅 L1「发送到对话」，无 agent 工具读写（KL-03）。
- 纯文本，无 Markdown；仅标签，无文件夹层级（KL-04、KL-05）。
- 单文件 client.js、无构建步骤（v0.1.0，KL-06／D-03）。
- 无 dock 入口快捷创建（仅面板新建）；无行级标签管理（标签经编辑区增删）（KL-07、KL-08）。

## 裁决与暂定项

已裁决（行为登记见 [docs/spec/behavior-changes.md](docs/spec/behavior-changes.md)）：

- 删除为轻确认对话框（D-08，AC-01）。
- 编辑为防抖自动保存 500ms（D-09，AC-02；取值为代码常量 AUTO_SAVE_DEBOUNCE_MS）。

仍暂定（待需求方裁决，跟踪见 [问题台账](docs/spec/issue-ledger.md)）：

- 标签长度上限 20、快捷条展示上限 6 条（Q-07／TBD-09）。
- 点击遮罩关闭面板（Q-08／TBD-10）。
- 导出文件名 `dsh-note-<会话前缀>-<时间戳>.json`（Q-10／TBD-12）。
- dock 与 overlay 注册 order（2、3、20）为暂定值。

## 验证状态

全部经实机验证（用户确认）：原范围 2026-12-15；修复轮新行为 4 项于 2026-12-16 复验通过。逐项证据、验证边界与复验命令见验收报告（第 3、8 节）。

## 开发与维护

- 无构建：client.js 为纯 JavaScript＋React.createElement（D-03）；宿主半 index.js 为空 apply。
- 红线：运行时依赖仅浏览器模块表的 react（R-07）；颜色仅 --dsw-alias-* 令牌（R-08）；组件外不写 DOM（R-09）；不写会话事件（R-10）。判据见 [docs/spec/security-redlines.md](docs/spec/security-redlines.md)。
- 测试：`npm test`（Vitest＋jsdom，148 例）；测试接缝为客户端工厂返回对象的 `__dshNote` 键。
- 文档门禁：`python3 scripts/doc_guard.py`（快检）；`--full` 另含负向夹具对账。
- 文档体系：[SPEC.md](SPEC.md)（规范索引）、[docs/DETAIL.md](docs/DETAIL.md)（插件详细说明，插件管理器详情页来源）、[docs/spec/](docs/spec/)（契约、红线、限制、台账、提交发版规范）、[AGENTS.md](AGENTS.md)（AI 协作上下文）、v0.1.0 工作记录与验收报告（[docs/spec/archive/work/work-v0.1.0/](docs/spec/archive/work/work-v0.1.0/)，只读）。