# SPEC 索引

dsh-note 规范体系入口。三层分离：本索引（薄）／docs/spec/ 细则分册（按需读）／AGENTS.md（AI 上下文）。

## 编号 → 文件

| 前缀 | 定义文件 | 说明 |
| --- | --- | --- |
| C | docs/spec/behavior-contracts.md | 对外契约，C-08 起；C-01～C-07 定义于 docs/spec/archive/work/work-v0.1.0/软件需求说明书.md 约束表 |
| AC | docs/spec/behavior-changes.md | 已接受的对外行为变更，已登记 → 已接受 |
| KL | docs/spec/known-limitations.md | 已知限制，有意不修 |
| OPEN | docs/spec/issue-ledger.md | 未收口项 |
| TBD | docs/spec/issue-ledger.md | 待取证项 |
| R | docs/spec/security-redlines.md | 红线，R-07 起；R-01～R-06 定义于 docs/spec/archive/work/work-v0.1.0/概要设计说明书.md 风险表；版本 HLD 风险续编号，R-15 见 docs/spec/archive/work/work-v0.2.0/概要设计说明书.md；R-18～R-20 见 docs/spec/archive/work/work-v0.3.0/概要设计说明书.md；R-21 见 docs/spec/archive/work/work-v0.3.2/概要设计说明书.md |
| D | docs/spec/decision-ledger.md | 决策台账，D-01 起；2026-12-21 自 AGENTS.md 迁入（D-36） |
| T | docs/spec/archive/work/work-v0.1.0/任务列表.md | 任务编号；v0.1.3 见 docs/spec/archive/work/work-v0.1.3/任务列表.md；v0.2.0 见 docs/spec/archive/work/work-v0.2.0/任务列表.md；v0.3.0 见 docs/spec/archive/work/work-v0.3.0/任务列表.md；v0.3.2 见 docs/spec/archive/work/work-v0.3.2/任务列表.md |
| FR | docs/spec/archive/work/work-v0.1.0/软件需求说明书.md | 功能需求；FR-015～FR-017 见 docs/spec/archive/work/work-v0.2.0/软件需求说明书.md；FR-018～FR-020 见 docs/spec/archive/work/work-v0.3.0/软件需求说明书.md |
| NFR | docs/spec/archive/work/work-v0.1.0/软件需求说明书.md | 非功能需求 |
| Q | docs/spec/archive/work/work-v0.1.0/软件需求说明书.md | SRS 待确认事项；Q-11 见 docs/spec/archive/work/work-v0.1.3/软件需求说明书.md 第 8 章；Q-12 见 docs/spec/archive/work/work-v0.2.0/软件需求说明书.md 第 8 章 |
| H | docs/spec/archive/work/work-v0.1.0/概要设计说明书.md | HLD 待确认事项 |
| S | docs/spec/archive/work/work-v0.1.0/软件需求说明书.md | 使用场景编号 |
| A | docs/spec/archive/work/work-v0.1.0/软件需求说明书.md | 假设编号；A-05 见 docs/spec/archive/work/work-v0.1.3/软件需求说明书.md；A-06 见 docs/spec/archive/work/work-v0.2.0/软件需求说明书.md；A-07 见 docs/spec/archive/work/work-v0.3.0/软件需求说明书.md；A-08 见 docs/spec/archive/work/work-v0.3.2/软件需求说明书.md |

## 编号别名映射

无。（规则：出现两套编号时指定一套为权威，映射表固定于本节；权威编号必须已定义；条目超过 20 条触发一次全局改写后清空。）

## 分册地图

| 分册 | 何时读 |
| --- | --- |
| docs/spec/behavior-contracts.md | 改动对外行为前（槽位 id、存储键、导出格式、UI 惯例） |
| docs/spec/behavior-changes.md | 登记或接受对外行为变更时（AC 两段式） |
| docs/spec/security-redlines.md | 代码审查与合并前 |
| docs/spec/known-limitations.md | 评估可行性边界与绕行方案时 |
| docs/spec/issue-ledger.md | 会话开始查未收口与待取证项 |
| docs/spec/decision-ledger.md | 记录新决策（记 D）或查决策凭据、裁决历史时（D 系列） |
| docs/spec/git-workflow.md | 提交、打 tag、推送前 |
| docs/spec/templates/工作流程.md | 新工作单元建立与角色流程澄清时（默认工作流程，D-22） |
| docs/spec/spec-workflows.md | 工作单元生命周期节点——项目开发文档编写、审查阶段修改、归档收口、发版、复查文档时（D-28） |
| docs/spec/archive/work/ | 完成版本工作记录（只读，D-13/D-14；历史追溯） |

## 当前基线

- 版本/tag：0.3.1——package.json、package-lock.json、profile 已安装行（链接式，随源码目录）与 git tag v0.3.1 一致。已安装：@local/dsh-note 0.3.1，链接式，enabled；远程 origin（github.com:cnhemiya/dsh-note，main 已推送）。取数：`git describe --tags`。
- 文档自检：`python3 scripts/doc_guard.py` 全 0（2026-12-29 复验，复查文档审计）；`--full` 另含负向夹具对账。
- 运行环境：DSH 0.4.0-rc.1（web profile，npm 安装；2026-12-29 经 cordis_inspect Runtime.getVersion 核实；v0.3.2 适配，D-38）。

## 维护规约

- 谁改：AI 负责新增条目、更新状态、校准数字、清死链；人类只做裁决与验收。
- AC 两段式（红线）：改动对外行为前，先登记 AC 条目（状态「已登记」），再改代码；变更生效并复验后置「已接受」。
- OPEN 四出口：✅ 已修（复验通过）／转 KL／转 AC／非问题（附取证依据）。TBD 取证后转 AC／KL 或关闭。条目保留，编号不复用。
- 不写快照：提交状态快照、批次号、过程叙述不写进规范库（写进 commit message）；AGENTS.md 状态栏只放指针。
- 编号规则：取前缀下一个未用编号；每个编号只在其分册表格首列或标题定义一次，他处只写编号引用；红线编号只增不改，废止标「已废止」＋日期＋依据。
- 状态词词表（状态列只允许）：待取证（TBD）／修复中（OPEN）／✅ 已修（OPEN）／非问题（OPEN）／已登记（AC）／已接受（AC）／有意不修（KL）／已废止（R）／收口、关闭（OPEN/TBD 终态）。
- 门禁规则与豁免：doc_guard 扫全仓 *.md（scripts/、.git、node_modules 除外）；解析前剔除代码围栏；只认「编号 → 文件」表登记的前缀；反引号文件名含 / 者视为外部安装文档跳过；无 package.json 且无 git 时版本检查跳过；ghost-file 检查豁免 work/ 目录——工作记录为时点文档，其中的前向引用（如工作流程中的验收报告）是计划而非事实；number-drift 检查豁免 docs/spec/archive/**——冻结归档声称不随全仓任务数现值重审（D-18）。
- work/ 工作状态（D-06 启用，修订 D-05 的相关部分）：work/ 根与其每个子目录各算一个工作单元；单元内标志互斥；标志名只允许 WORKING.WORK-STATUS（进行中）、REVIEW.WORK-STATUS（审查中）、COMPLETE.WORK-STATUS（已完成，仅人可置改删）；状态机：待处理 ↔ WORKING ↔ REVIEW → COMPLETE，跳过 REVIEW 直达 COMPLETE 非法，回退须凭据（commit message 引用已定义 D-xx）；三态投影仅作展示层：⏳ 无标志、🔄 WORKING 或 REVIEW、✅ COMPLETE，不得写入条目状态列；标志必须被 git track（无 git 时门禁跳过该项）。更改申请走新开 OPEN 或 D-xx 等人裁决，不另造平行流程。归档区维持不启用（D-05）。diff 类检查（非法迁移、COMPLETE 与归档凭据）在 git 仓库建立后由 CI 执行。
- 工作单元目录命名（D-39）：`work-v<T>`（如 work-v0.3.2），`work-` 前缀固定不可省，与 docs/spec/archive/work/ 下完成单元目录名一致；不以裸 `v<T>` 作目录名。
- 归档（D-13，落点经 D-14 修订）：完成版本的工作记录整目录移至 docs/spec/archive/work/；归档目录只读；活文档引用指针同步改址；门禁照扫归档目录，回索引页眉检查豁免归档内部（对齐 spec-helper 归档区豁免）；归档区全套规则（归档独占定义、锚点、引用收敛）仍不启用（D-05/D-14）。
- 再拆分：章节原始编号不变；每篇分册顶部有回索引页眉；自检通过。
