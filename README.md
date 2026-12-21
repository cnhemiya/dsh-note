# dsh-note

语言：中文 | [English](README.en.md) · [GitHub](https://github.com/cnhemiya/dsh-note)

[![Version](https://img.shields.io/badge/version-0.3.0-blue)](https://github.com/cnhemiya/dsh-note/releases)
[![License](https://img.shields.io/badge/license-MulanPSL--2.0-green)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%E2%89%A50.3.0--rc.2-orange)](package.json)

> 与 AI 对话时随手记——嵌入会话区的便签，一键送到对话里。

dsh-note 是 DeepSeek Harness（DSH）的便签插件：在会话内记录纯文本便签，并把内容发送到当前对话供 AI 直接使用。纯前端实现，数据只留在浏览器——记录时不必切换工具，笔记的去向也完全由你掌控。

![便签管理面板一览：列表、搜索筛选、编辑区与导入导出；header 右侧为选项区设置入口（v0.2.0）](assets/images/panel.png)

## ✨ 特性

- **嵌入会话区**：输入框工具行右侧的便签图标入口，输入卡片下方的 dock 置顶快捷条——不离开对话即可记录与取用。
- **跨对话共享**：全部便签存于单一全局共享池，任意对话可见可用；置顶便签在任意对话的快捷条呈现（v0.3.0）。
- **无脑记录**：500ms 防抖自动保存、未保存指示；删除经轻确认对话框；弃用的空便签自动清理。
- **快速取用**：关键词大小写不敏感搜索、「仅看置顶」筛选，置顶便签恒在顶部。
- **送到对话**：便签内容插入当前会话输入区（不自动发送），AI 即可基于它工作——编辑区发送以当前草稿为准，所见即所得。
- **个性化选项**：面板设置按钮进入选项区——语言（跟随系统／中文／英文，插件级覆盖）、图标大小（12–256px）与面板宽高（320–1280px）设置，浏览器级全局持久化。
- **数据归你**：JSON 导入导出备份与迁移；无网络、无埋点，数据不离开浏览器。

## 📦 安装

前提：DSH 0.3.0-rc.2 或兼容版本（`engines.dsh` 下界 `^0.3.0-rc.2`）。

**插件管理安装（本地目录）**：在 DSH 插件管理中添加本目录（本地目录安装，plugin_manager 的 `install_bundle`）。安装后默认启用，输入框工具行出现便签图标入口。

**源码安装**：

```bash
# 取源码并安装进指定 profile（目录链接安装）
git clone https://github.com/cnhemiya/dsh-note.git dsh-note
dsh plugin --profile web add ./dsh-note

# 或直接从 GitHub 仓库安装（无需 clone）：
dsh plugin --profile web add github:cnhemiya/dsh-note
```

> profile 名可更换——示例用 `web`（最常用的 profile）；安装进其他 profile 时换成对应名字。本仓库为开源项目（MulanPSL-2.0），仓库地址与 clone 命令可公开引用。

**生效规则**：插件代码或 cordis.patch.yml 改动需重启 DSH；仅界面改动刷新页面即可。

## 🚀 快速开始

1. 打开任意会话——输入框工具行右侧出现便签图标入口。
2. 点击入口打开管理面板，点「新建便签」输入内容——500ms 后自动保存，保存钮短暂显示未保存指示。
3. 置顶一条重要便签——它恒在列表顶部并出现在 dock 快捷条，任意对话都可见。
4. 点「发送到对话」——便签内容进入输入区，按下发送，AI 即可看到。

## 📖 使用说明

- **入口与面板**：点击工具行入口打开浮层管理面板（列表、搜索筛选、编辑区、导入导出）；Escape 关闭。入口为无边框图标按钮，面板打开时以背景高亮标识。
- **记录**：新建后输入即自动保存；切换便签或收起编辑区会先落盘；弃用的空便签在关闭时自动清理。
- **删除**：点删除钮先经确认对话框——确认删除，取消或 Escape 保留并归还焦点。
- **置顶与快捷条**：置顶便签恒在列表顶部并出现在 dock 快捷条（跨对话共享——任意对话可见）；点击快捷条条目打开该便签，旁侧按钮直接发送到当前对话。
- **搜索与筛选**：关键词搜索；「仅看置顶」开关；两者组合生效，可一键重置。
- **导入导出**：操作区导出全局便签（全量或所选）为 JSON；导入先预览数量与冲突明细（同 id 且版本不同），再选择覆盖或跳过；旧版文件（含 sessionId）导入时该字段忽略。
- **发送到对话**：便签内容插入当前对话输入区（不自动发送），由你随后发送——便签无会话归属，在任一对话发送都进入该对话的输入区；编辑区发送以当前草稿为准（所见即所得），行与快捷条发送已保存内容。
- **选项区**：面板 header 设置按钮进入选项视图；语言三态（默认跟随系统，显式选择仅覆盖便签插件界面）；图标大小数字输入（12–256px，非法值回落并内联提示）；面板宽度／高度数字输入（320–1280px，宽固定、高为随内容收缩的上限）；恢复默认按钮与图标大小同行。设置即生效、跨会话保持，不随导入导出。

> 部分交互仍为暂定值（遮罩点击关闭、导出文件命名、快捷条数量上限等），跟踪见[问题台账](docs/spec/issue-ledger.md)。

使用手册（安装、操作、设置、故障排除）见 [docs/manual/manual.zh_CN.md](docs/manual/manual.zh_CN.md)；行为细节（字段、键位、状态机）见 [docs/DETAIL.md](docs/DETAIL.md)——它也是插件管理器详情页的来源。

### 数据与隐私

- 存储于浏览器本地（localStorage），按会话分区——便签随会话独立，不跨会话共享。
- 无网络请求、无埋点、无账号系统；数据不离开浏览器。
- **注意**：换浏览器或清缓存会丢数据——建议定期 JSON 导出备份。

### 已知限制

- 换浏览器或清缓存丢数据（备份方式见上）。
- 便签会话内独立，不跨会话共享。
- AI 联动仅「发送到对话」；agent 不主动读写便签。
- 纯文本，无 Markdown；平面便签（无标签、无文件夹层级）。
- 无 dock 入口快捷创建（仅面板新建路径）。

完整清单与接受理由见 [docs/spec/known-limitations.md](docs/spec/known-limitations.md)。

## 🛠️ 开发指南

源码为 src/ 模块（纯 JavaScript＋React.createElement，按功能划分），经 esbuild 打包为 client.js（构建产物，勿手改）；宿主半为空 apply。

```bash
npm run build                   # 构建 client.js（esbuild 打包 src/；改 src/ 后须重建）
npm test                        # 测试（Vitest＋jsdom；pretest 先构建，防消费过期产物）
python3 scripts/doc_guard.py    # 文档门禁快检；--full 另含负向夹具对账
```

实现约束见 [AGENTS.md](AGENTS.md)；决策台账与规范体系见 [SPEC.md](SPEC.md)（含分册地图与编号体系；决策台账 docs/spec/decision-ledger.md）；改动对外行为前请先读行为契约与红线分册（入口见 SPEC.md 分册地图）。

## 📄 许可证

木兰宽松许可证第2版（MulanPSL-2.0），详见 [LICENSE](LICENSE)。
