# 问题台账（OPEN / TBD 系列）

[← 返回 SPEC 索引](../../SPEC.md)

> OPEN：未收口项，收口走四出口（✅ 已修／转 KL／转 AC／非问题），条目保留，编号不复用。
> TBD：待取证项，取证后转 AC／KL 或关闭。
> 风险项不在此重复：R-01～R-06 定义于概要设计说明书「8.1 风险」。

## OPEN（未收口项）

| 编号 | 问题 | 状态 | 日期 | 依据（AC/KL/commit＋复验命令） | 关联 |
| --- | --- | --- | --- | --- | --- |
| OPEN-01 | client.js 越过拆分触发条件（约 1500 行）：实测 2891 行／128324 字节（2026-12-21 复测，v0.3.0 全局化后；2026-12-18 为 2846 行／125737 字节）；拆分已裁决（D-31：按功能拆 src/＋esbuild 打包、保持纯 JavaScript），任务 T-038（T-033 后、T-034 前） | ✅ 已修 | 2026-12-15 | 审查报告有条件通过条件 2 及复审确认；收口（2026-12-21，T-038 完成）：拆 src/ 11 模块（最大 783 行，触发线判据移至 src/ 模块体量）＋esbuild 打包，client.js 转构建产物；复验：`wc -l src/*.js`、`npm run build`、`npm test`（190/190）、实机三槽位注册 active（cordis_inspect Slots.listSubTree） | R-06、KL-06、D-03、D-31、T-038 |

## TBD（待取证）

| 编号 | 待取证事项 | 缺什么条件 | 取证动作（可粘贴命令或步骤） | 取证后出口 |
| --- | --- | --- | --- | --- |
| TBD-01 | inputActions 契约：写会话输入区的方法、参数与副作用 | 当前 DSH 版本未验证 | cordis_inspect 查询：platform client、provider Slots、method listSubTree、input root 为 conversation.composer.dock，核对标准 props；再读 dsh-client-ui-conversation 包源码中 InputActions 类型定义 | 已关闭（2026-12-16：契约经类型定义核实——captureInsertion／insertText／setDraft／submit；实机发送验证通过（原范围＋所见即所得复验）；复验：tests/integration/sendBridge.test.js 与 render.test.js 发送用例） |
| TBD-02 | 客户端侧 AgentContext 的注入方法可用性（L1 备选路径） | 同上 | 经客户端 Service.listService 核对 sessions 服务 scope(sessionId) 返回的 AgentContext 契约 | 已关闭（2026-12-16：非问题——主路径 inputActions 已验证可用，备选路径无需启用；复验：tests/integration/sendBridge.test.js） |
| TBD-03 | dsh.client.inject 是否追加承载 shell.overlay 的宿主包（激活次序） | 影响未证实 | 用 Slots.listSubTree 查 shell.overlay 声明条目归属（declaredBy 字段）；安装后对比激活次序 | 已收口（非问题，2026-12-16：现 inject 仅 conversation 包，安装 applied 无警告、三行注册 active；复验：cordis_inspect Slots.listSubTree） |
| TBD-04 | 测试框架最终选型（建议 Vitest＋jsdom） | 测试框架尚未建立（代码已就位） | T-010 时复核选型与环境约束；建立后运行测试命令并与门禁 --full 对账 | 已关闭（2026-12-16：选型 Vitest＋jsdom＋react（devDependencies，不入 bundle）；`npm test` 148/148 通过；复验：`npm test`） |
| TBD-05 | 性能响应指标与 client.js 体积预算最终值 | 需求方未裁决指标 | 互动确认；代码实现后在实机页面测列表操作反馈与面板打开 | 转 AC／KL 或关闭 |
| TBD-06 | 存储选型判据（localStorage 或 IndexedDB） | T-001 未执行 | 执行 T-001：估算单会话便签量与内容大小，对照 5MB 配额给出判据 | 已关闭（2026-12-16：判据交付于概要设计 5.4 节——单会话 ≤200 条且均 ≤2KB、总量 5MB 配额内则 localStorage，否则 IndexedDB；存储层按此实现并带容量守卫；复验：`npm test` 存储适配器容量守卫用例） |
| TBD-07 | 删除便签是否需确认对话框或撤销支持 | 需求方未裁决（SRS Q-05） | 互动确认 | 已转 AC-01（收口，2026-12-15 用户裁决：轻确认对话框） |
| TBD-08 | 编辑保存时机：自动保存还是显式保存；裁决记录须含弃用空便签残留副作用（审查报告偏离 f） | 需求方未裁决（SRS Q-06） | 互动确认 | 已转 AC-02（收口，2026-12-15 用户裁决：自动保存；空便签残留副作用随关闭清理消解） |
| TBD-09 | 置顶快捷条展示上限（标签输入约束部分随 FR-011 退役失效，v0.1.3） | 需求方未裁决（快捷条上限部分；SRS Q-07） | 互动确认 | 转 AC／KL 或关闭 |
| TBD-10 | 面板点击遮罩外是否关闭；卸载插件是否连带清除数据 | 需求方未裁决（SRS Q-08） | 互动确认 | 转 AC／KL 或关闭 |
| TBD-11 | 是否需要全局（跨会话）导出 | 需求方未裁决（SRS Q-09） | 互动确认 | 已关闭（2026-12-21，v0.3.0／AC-06）：全局化使导出天然全池（无会话维度，C-11 修订），Q-09 随之消解；复验：importExport 测试与 AC-06 实机复验 |
| TBD-12 | 导出文件命名规则 | 需求方未裁决（SRS Q-10） | 互动确认 | 转 AC／KL 或关闭 |
