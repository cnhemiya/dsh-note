# 行为契约（C 系列，C-08 起）

[← 返回 SPEC 索引](../../SPEC.md)

> 编号沿用：C-01～C-07 定义于 docs/spec/archive/work/work-v0.1.0/软件需求说明书.md 约束表，本册自 C-08 起编号。
> 来源：v0.1.0 基线冻结（会议记录）与前端概要设计（HLD），2026-12-15。
> 契约 = 对外不可破坏的承诺；改动前先在 behavior-changes.md 登记 AC（两段式）。

| 编号 | 契约 | 复验方法 | 关联 |
| --- | --- | --- | --- |
| C-08 | 槽位注册 id：note-entry 注册于 conversation.input.right（工具行右侧，v0.1.3／AC-03）；note-pinned-strip 注册于 conversation.composer.dock；note-panel 注册于 shell.overlay；自有 id 与宿主条目并列追加，不替换；按 id 过滤的属主以这些 id 寻址 | cordis_inspect Slots.listSubTree 查注册 id 与三槽归属；实机页面入口于工具行右侧可见且可开合 | 概要设计「4.2 注册要点」；AC-03；D-17 |
| C-09 | 存储键：dsh-note:meta 存 schemaVersion 封套（当前 3；迁移时记 sourceVersion 来源）；dsh-note:notes 存全局共享池（单键 {notes:[...]}，全部便签、无会话维度；旧会话分区 dsh-note:s:会话id 为迁移来源——读取时合并入池并删除旧键）；dsh-note:prefs 存插件设置（浏览器级全局、跨会话；JSON {language, iconSize, panelWidth, panelHeight}，无封套，读时规范化容错；经 AC-05／AC-07 扩展）；命名空间前缀与同原点其他插件共存 | 浏览器开发者工具 Application 面板核对键名与内容；封套 schemaVersion=3 与旧分区迁移后删除核对 | 概要设计「5.4 本地存储方案」；AC-05、AC-06、AC-07；D-29 |
| C-10 | 便签实体字段：id、content、pinned、createdAt、updatedAt（sessionId 随 v0.3.0／AC-06 移除——全局共享池无会话归属；tags 随 v0.1.3／AC-04 移除；旧 v1／v2 数据规范化静默丢弃 tags／sessionId）；plain JSON，前向兼容 | 导出文件核对字段齐全、无 sessionId 且含 schemaVersion；旧 v1／v2 数据导入核对 tags／sessionId 丢弃、内容无损 | 软件需求说明书「6.1 数据实体与关系」；AC-04、AC-06 |
| C-11 | JSON 导出格式：含 schemaVersion（当前 3）与 exportedAt；条目不含 tags 与 sessionId（v0.3.0／AC-06）；导出再导入无损往返；旧版 v1 文件（含 tags）与 v2 文件（含 sessionId）可导入，相应字段忽略、其余无损 | 导出后导入，核对数量、字段、内容一致；含 tags 的 v1 与含 sessionId 的 v2 文件导入核对字段忽略、内容无损 | FR-012、FR-013；AC-04、AC-06 |
| C-12 | 会话隔离：读写只访问当前会话分区，不跨会话（已废止 2026-12-21，由 C-17 便签全局可见取代） | 两个会话分别建便签，互不出现 | C-03、C-17 |
| C-13 | L1 发送范围：发送至当前对话（v0.3.0／AC-06 修订——发送目标为当前活动会话，而非便签原属会话；便签无会话归属字段；无动作面时报 no-input） | 会话 A 建便签，在会话 B 打开面板触发发送，核对内容进入会话 B 输入区；便签实体无会话字段 | FR-014；AC-06；C-17 |
| C-14 | UI 宿主惯例：颜色仅引用 --dsw-alias-* 主题令牌（装饰除外）；可见文本经 locale 服务；类名前缀 dn- | client.js 中 grep 颜色字面量与硬编码文案；实机明暗主题切换核对 | 概要设计「3 技术选型与理由」「7.3 兼容性」 |
| C-15 | engines.dsh 下界 ^0.3.0-rc.2（预发布后缀精确复制） | package.json engines 字段核对；不匹配版本安装返回 incompatible-version | 概要设计「6.2 清单与声明要点」 |
| C-16 | 浮层 click-through 应对：note-panel 根节点自行声明指针事件；关闭态渲染空节点 | 实机面板可点击；关闭态零占位、不拦截交互 | 概要设计「2.3 槽位拓扑」 |
| C-17 | 便签全局可见：便签存于单一全局共享池，跨对话可见可用；读写不再按会话分区；取代 C-12（会话隔离，已废止 2026-12-21） | 两个不同会话分别建便签，核对任一面板与快捷条均可见；自查：`grep -n "sessionId" client.js` 便签级读写零命中；合法命中限当前对话 UI 状态（uiStore、槽位 props、选择集重置）与迁移兼容层（T-035 审查阶段细化） | AC-06；D-29；C-09、C-10、C-11、C-12、C-13 |
