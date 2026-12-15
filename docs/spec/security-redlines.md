# 安全红线（R 系列，R-07 起）

[← 返回 SPEC 索引](../../SPEC.md)

> 编号沿用：R-01～R-06 定义于 docs/spec/archive/work/work-v0.1.0/概要设计说明书.md 风险表，本册自 R-07 起编号。
> 红线写判据（不写手段），违反即不予合并。编号只增不改；废止标「已废止」＋日期＋依据，编号永不复用。
> 自检问题：这条红线会不会把一种正确做法误杀？会，就改判据。

| 编号 | 红线条款（判据式） | 事故来源 | 验证方法（可粘贴） | 关联 |
| --- | --- | --- | --- | --- |
| R-07 | 插件运行时依赖仅浏览器模块表的 react；不将宿主 Client 包（primitives、store 等）作为模块 require，允许复制其模式并改类名 | DSH 惯例：宿主 Client 包无预告变化，抛错组件会清空整个槽位条目 | `grep -nE "require\(['\"]@deepseek-ai" client.js` 无输出 | C-14 |
| R-08 | 颜色必须可追溯到 --dsw-alias-* 主题令牌；例外须标注为装饰元素并在源码注明 | 概要设计「7.3 兼容性」：令牌重命名时外观降级但不破渲染 | `grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" client.js` 命中项均有装饰标注 | C-14 |
| R-09 | 不在组件外写 DOM；不向 document.body 追加第二个应用；浮层经槽位或宿主 portal 机制 | DSH 惯例：插件 UI 是宿主 UI 的一部分，用户只应看到一个应用 | `grep -n "document\.body" client.js` 无输出（宿主 portal 调用不计为直接追加） | C-08、C-16 |
| R-10 | v0.1.0 不写会话事件；后续如需写入，封套须带 ignorable 语义，未知事件类型不破旧读者 | DSH 惯例：无 ignorable 标记的未知存储事件会令 Session 拒绝重开 | `grep -nE "session\.append|appendPluginRecord" client.js index.js` 无输出 | — |