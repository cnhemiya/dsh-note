# 行为变更（AC 系列）

[← 返回 SPEC 索引](../../SPEC.md)

> 两段式（红线）：改动对外行为前，先登记（状态「已登记」），再改代码；生效并复验后置「已接受」。置位由人裁决。
> 表头固定，四段必填非空：影响接口／变更前／变更后／破坏点；破坏点须含调用方自查（一行可粘贴的检测）。
> 新增取本册下一个未用编号，编号不复用。

## 已登记（决策已裁决，代码尚未生效）

| 编号 | 影响接口 | 变更前 | 变更后 | 破坏点 | 关联 |
| --- | --- | --- | --- | --- | --- |

## 已接受（已生效且复验通过）

| 编号 | 影响接口 | 变更前 | 变更后 | 破坏点 | 关联 |
| --- | --- | --- | --- | --- | --- |
| AC-05 | 面板结构（header 关闭钮旁新增选项区）；入口图标渲染（NoteBrandIcon 尺寸）；插件 UI 文案解析（插件级语言覆盖）；存储布局（新增浏览器级全局设置键）；导出导入格式（不变） | 面板无选项区（header 仅标题＋关闭钮，工具栏仅新建/导入/导出）；入口图标固定 20px；插件文案纯随 DSH 全局语言设置（无插件级开关）；存储键仅 dsh-note:meta 与 dsh-note:s:会话id | header 新增设置图标按钮进入选项视图；语言设置（下拉列表三态：跟随系统／中文／英文，默认跟随系统＝随 DSH 全局语言，显式选择为插件级覆盖仅影响便签 UI；控件形态经 D-24 修订）；图标大小设置（数字输入 12–256px 整数、默认 20、非法值回落默认，仅作用入口图标；上限经 D-24 修订）；设置独立键持久化（命名 HLD 定）、跨会话生效；设置不纳入导出导入 | 断言入口图标固定 20px、面板无选项区、存储键集合的测试；自查：`grep -n "NoteBrandIcon\|size: 20" client.js tests/`；render 测试需新增选项区与设置持久化用例 | D-20、D-24、C-09、C-11、docs/spec/archive/work/work-v0.2.0/会议记录.md |
| AC-01 | 便签删除交互（handleDelete、列表行删除钮与编辑区删除钮） | 即删即生效＋4 秒「便签已删除」toast，无确认无撤销（已安装现状） | 删除前轻确认对话框（宿主 Modal 惯例：焦点管理、Escape 取消、确认/取消后焦点归还），确认后才删除；已删除 toast 保留 | 断言即删的调用方与测试；自查：`grep -rn "handleDelete" client.js tests/`；render/flows 删除路径测试需同步加确认步骤 | D-08、TBD-07、UX-002、KL-01 |
| AC-02 | 保存时机（updateNote 持久化、发送到对话内容、保存钮、新建与关闭路径） | 显式保存；发送发已保存内容（与草稿可不一致）；无脏指示；空便签立即持久化且关闭后残留 | 编辑防抖自动保存（取值由开发定并记录）；防抖窗口内保存钮示未保存指示；切换/收起自动保存当前草稿；发送发当前草稿（所见即所得）；关闭时弃用清理空便签；内容未变时 updateNote 跳过 updatedAt 与重排 | 断言显式保存与更新时序的测试；自查：`grep -rn "保存\|save" tests/`；store 时序断言需同步 | D-09、TBD-08、UX-001、UX-003、UX-004 |
| AC-03 | 槽位注册与入口形态（C-08）：note-entry 注册槽、入口 UI、dock 区占用 | note-entry 注册于 conversation.composer.dock（输入卡片下方），形态为图标＋「便签」文本，为面板唯一入口 | note-entry 迁至 conversation.input.right（工具行右侧、模型选择器之前），形态纯图标（aria-label／tooltip 保留，locale 键 entry.label）；原 dock 入口移除，dock 区仅剩 note-pinned-strip；activity 展开时工具行整排隐藏、入口随之隐藏（裁决接受） | 按 dock 槽寻址 note-entry 的属主与测试；自查：`grep -n "SLOT_DOCK\|composer.dock" client.js tests/` 中入口注册不得再指向 dock；注册断言测试同步改 input.right 槽 | D-17、C-08、docs/spec/archive/work/work-v0.1.3/会议记录.md |
| AC-04 | 便签实体字段（C-10）与 JSON 导出格式（C-11）；标签筛选与编辑区标签交互 | 实体含 tags 字段；面板有标签输入区与标签筛选 chip 行；导出含 tags；schemaVersion 1 | 实体无 tags（旧数据规范化静默丢弃）；标签筛选移除，保留关键词＋仅看置顶；导出不含 tags；schemaVersion 2；旧版导出文件（含 tags）可导入且忽略 tags | 断言 tags 字段、addTag／removeTag、标签筛选的测试与调用方；自查：`grep -rn "addTag\|removeTag" client.js tests/` 无业务命中（按防错清单以语法解析复核）；importExport／notesStore／searchFilter 断言同步 | D-17、C-10、C-11、Q-11（已确认） |
| AC-06 | 便签数据存储与读写（storageAdapter、notesStore 会话分区）；便签实体字段（C-10）；JSON 导出导入格式（C-11）；会话隔离（C-12）；L1 发送范围（C-13）；置顶快捷条（PinnedStrip）；搜索与筛选（searchFilter） | 便签按会话分区存储（dsh-note:s:<会话id>），实体含 sessionId，读写只访问当前会话（C-12）；L1 发送仅至便签所属会话（C-13）；置顶快捷条仅展示当前会话置顶；搜索筛选限于当前会话；SCHEMA_VERSION 2 | 便签合并为单一全局共享池，跨对话可见可用；移除 sessionId 字段；C-12 退役、由 C-17（便签全局可见）取代；L1 发送改为发送至当前对话（C-13 修订）；置顶快捷条展示全部置顶（跨对话）；搜索筛选跨全局池；既有会话分区合并入全局池、SCHEMA_VERSION 2→3；旧导出文件（含 sessionId）导入时忽略该字段、其余无损 | 断言会话分区、sessionId 字段与 C-12／C-13 语义的测试与调用方；自查：`grep -n "sessionId\|SESSION_KEY_PREFIX\|dsh-note:s:" client.js tests/` 命中应收敛于存储迁移、兼容与当前对话 UI 状态（便签级读写零会话，T-035 审查阶段细化）；notesStore／importExport／searchFilter 断言同步 | D-29、C-09、C-10、C-11、C-12、C-13、docs/spec/archive/work/work-v0.3.0/会议记录.md |
| AC-07 | 选项区（OptionsView）；面板卡片渲染（.dn-panel-card 尺寸）；设置对象与持久化（prefsStore、dsh-note:prefs）；恢复默认行为 | 面板卡片固定 width:380px、max-height:72vh；选项区仅语言与图标大小；设置为 {language, iconSize}；恢复默认仅重置此二项 | 选项区新增「面板宽度」「面板高度」（像素数字输入、与图标大小同款式、非法值回落默认并内联提示）；宽默认 380px 范围 320–1280px；高为固定像素（取代 72vh 上限）默认 640px 范围 320–1280px；面板卡片宽高由设置驱动；设置扩展为 {language, iconSize, panelWidth, panelHeight}（浏览器级、跨会话）；恢复默认一并重置面板大小 | 断言固定 380px／72vh、设置字段集与恢复默认行为的测试与调用方；自查：`grep -n "380px\|72vh" client.js` 面板尺寸字面量应迁移为设置驱动；prefsStore／OptionsView 测试同步 | D-29、C-09、docs/spec/archive/work/work-v0.3.0/会议记录.md |
| AC-08 | 提示条自动消失时长（FeedbackToast）；时长参数出处（TOAST_DISMISS_MS） | 全部提示条统一 4 秒自动消失（TOAST_DISMISS_MS=4000，constants.js）；删除／保存成功提示亦 4 秒 | 成功／info 类 2 秒、错误类保持 4 秒（按通知级别区分，用户裁决 2026-12-21）；时长参数移入 src/config.js（INFO_TOAST_MS=2000、ERROR_TOAST_MS=4000，toastDurationMs 按级别解析）；constants.js 不再持时长；手动关闭（×）与提示内容不变 | 断言 4000 常量、TOAST_DISMISS_MS 接缝键与统一时长的测试与调用方；自查：`grep -rn "TOAST_DISMISS_MS" src/ tests/` 应仅余接缝移除记录（源码零命中）；FeedbackToast 相关测试同步 | D-33、T-040、AC-01（已删除提示保留，时长随本条） |
