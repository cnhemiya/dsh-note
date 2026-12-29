# AGENTS.md

## 项目概述

dsh-note —— DeepSeek Harness「便签」插件（客户端 UI 插件，纯前端，无宿主侧代码）。v0.1.0 与 v0.1.3 已交付并归档：链接式安装于 web profile，验收通过（v0.1.0 2026-12-16；v0.1.3 2026-12-18）；v0.2.0 验收通过并归档（2026-12-18，D-26）；v0.2.1 已发版（2026-12-18，docs-only：工作流程分册固化与改名，无插件代码变更）；v0.3.0 已发版（2026-12-21，tag v0.3.0；验收通过并归档，D-37）；v0.3.2 验收通过并归档（2026-12-29，D-40；DSH 0.4.0-rc.1 宿主适配，版本发版候指示）——工作记录见 docs/spec/archive/work/（work-v0.1.0/、work-v0.1.3/、work-v0.2.0/、work-v0.3.0/、work-v0.3.2/）。当前无活跃工作单元。规范体系入口见 SPEC.md。

## 状态指针

- 当前基线：见 SPEC.md「当前基线」节。
- 未收口项：见 docs/spec/issue-ledger.md（OPEN 与 TBD 表）。
- 需求与设计记录：docs/spec/archive/work/（work-v0.1.0/、work-v0.1.3/、work-v0.2.0/、work-v0.3.0/ 与 work-v0.3.2/：会议记录、任务列表、SRS、HLD、审查报告、验收报告等；已归档，只读，D-13/D-14）。
- 开发流程（角色分工与顺序）：见 docs/spec/templates/工作流程.md（默认流程，D-22；读取设计文档 → 建目录 → 开发工程师实现 → 审查循环 → 测试循环 → 项目经理验收）。
- 工作状态：见 work/ 各工作单元目录下的 .WORK-STATUS 标志文件（规约见 SPEC.md 维护规约）。
- 决策台账：见 docs/spec/decision-ledger.md（D 系列；AI 新增条目、人类裁决；本文件不再承载台账条目）。

## 必跑命令

- 文档门禁快检：`python3 scripts/doc_guard.py`
- 文档门禁全量对账（含负向夹具）：`python3 scripts/doc_guard.py --full`
- 测试：`npm test`（Vitest＋jsdom，195 例；取数：`npm test 2>&1 | grep "Tests"`）
- 构建：`npm run build`（esbuild 打包 src/ 为 client.js，D-31／T-038；改 src/ 后须重建；`npm test` 经 pretest 先行构建）；lint 未配置（待确认）

## 仓库结构

- `SPEC.md` —— 规范索引：编号 → 文件、分册地图、当前基线、维护规约
- `docs/spec/` —— 细则分册（按索引分册地图按需读）、模板（templates/工作流程.md，默认工作流程，D-22；单元建立时复制至单元目录，D-23）与归档区（archive/work/ 存完成版本工作记录，只读，D-13/D-14）
- `work/` —— 版本化工作记录与工作状态标志（work-v0.1.0、work-v0.1.3、work-v0.2.0、work-v0.3.0、work-v0.3.2 已归档，D-13/D-14；后续版本单元在此创建）
- `scripts/` —— 文档门禁与负向夹具、图像降采样工具（downsample_image.py，D-27）、client.js 构建脚本（build.mjs，D-31／T-038）
- 插件代码：package.json、cordis.patch.yml、index.js、client.js（构建产物，勿手改）、src/（源码模块，esbuild 打包为 client.js）、locale/、icon.svg、docs/（manual/ 使用手册——manual.zh_CN.md 中文与 manual.en.md 英文、DETAIL.md、spec/、changelog/——每版本变更日志：面向用户与软件、上半中文下半英文；结构见概要设计说明书 4.1）；tests/、vitest.config.js、node_modules/（测试用，不入 bundle）

## Never 规则

- 同一事实不要两处复述；他处只写编号（如 C-08），复述即复制未来的漂移。
- 未复验不得写「已完成」；「✅ 已修」必须附复验命令或步骤。
- 编号不复用：关闭的编号永不复用；每个编号只定义一次。
- 不改冻结历史记录正文（已归档至 docs/spec/archive/work/work-v0.1.0/，D-13/D-14；会议记录、SRS、HLD、工作流程）；可附加变更批注块（D-11：仅指针、不复述内容）；任务列表.md 活跃期为活文档、按工作流程环节 9 对账更新，归档后随目录冻结（D-07）。
- 不把宿主 Client 包作为插件模块加载；颜色只引用 `--dsw-alias-*` 主题令牌（判据见 docs/spec/security-redlines.md）。
- 变更完成后不自动 `git commit`／`git push`：保持工作区现状，仅在用户明确指示时执行（D-15）。

## 防错清单

1. 别数关键字，用 AST／语法解析。计数会把注释、docstring、字符串里的命中当事实。
2. 脚本报红或报绿，先怀疑脚本。自查：正则是否失配、变量是否未注册导致静默返回空、谓词签名是否对、桩是否支持被测代码用到的协议。
3. 别凭记忆描述旧行为，把旧版本导出来与新版本并排跑。任务书里写错前提，会让实现者忠实地把正确行为改坏。
4. 改动代码/配置时的文本替换必须带 `assert`，否则没匹配上就是静默通过。
5. 副本／实验环境必须自证「跑的就是副本」（打印模块 `__file__`，或注入 `raise ImportError` 验证退出码非 0），并排除复制来的字节码缓存。
6. 不要为了指标归零而放宽检查（关类型检查、调低行长、删用例、标 skip/xfail）。「让门禁绿」与「让门禁没牙」只有一线之隔。
7. 覆盖率／用例数不是目标：为凑数写的镜像测试只会误导下一个人。主动不测的部分，把理由写进文档。
8. 退出码 0 ≠ 做了事。关键命令后验证副作用：`git add` 后看 `git diff --cached`、文本替换后看 diff、生成文件后看文件存在。静默空操作比报错更危险。

## 文档导航

- `SPEC.md` —— 规范索引（编号 → 文件、分册地图、基线、维护规约）
- `docs/spec/behavior-contracts.md` —— 对外契约
- `docs/spec/behavior-changes.md` —— 行为变更登记（AC 两段式）
- `docs/spec/security-redlines.md` —— 红线（审查/合并前读）
- `docs/spec/known-limitations.md` —— 已知限制
- `docs/spec/issue-ledger.md` —— 未收口与待取证
- `docs/spec/decision-ledger.md` —— 决策台账（D 系列，自 AGENTS.md 迁入，D-36）
- `docs/spec/git-workflow.md` —— 提交与发版规范
- `docs/spec/spec-workflows.md` —— 工作流程分册（单元生命周期与文档维护六流程，D-28）
