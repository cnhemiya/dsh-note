# 提交与发版规范（git-workflow）

[← 返回 SPEC 索引](../../SPEC.md)

> 仓库 git 已建立并完成首次提交与推送（2026-12-16）：origin github.com:cnhemiya/dsh-note，main 与附注 tag v0.1.0 已同步；本册规约持续生效（后续提交、发版、推送均按本册执行）。

## diff 三条铁律

```bash
git --no-pager diff --no-ext-diff                      # 绕开全局 external diff（meld 等常与自动化不兼容）
git --no-pager diff --no-ext-diff --ignore-cr-at-eol   # 行尾未收敛时才能看清真实改动
git ls-files --eol                                     # 区分 index 侧与工作区侧的行尾
```

## 行尾策略

- `.gitattributes` 设 `* text=auto eol=lf`；行尾敏感扩展名（脚本、配置、被逐行解析的文件）显式 `eol=lf`；Windows 批处理显式 `eol=crlf`；二进制显式 `binary`。
- `.gitignore` 陷阱：模板式无锚定规则（如 `lib/`、`var/`、`target/`）会匹配任意深度、静默吞掉真实源码目录——改根锚定 `/lib/`，并确认原顶层规则仍能覆盖构建产物。

## 提交拆分

- 行尾规范化单独成 commit 且做到「纯行尾」：`.gitattributes` 须在前置「仓库配置」commit 单独提交。步骤：备份工作区版本 → 暂放 HEAD 内容转 LF → `git add --renormalize .`（必须带 pathspec，裸命令是静默空操作）→ 确认 `git diff --cached --stat` 非空再提交 → 恢复内容改动。验证：`git --no-pager diff --no-ext-diff --ignore-cr-at-eol <c>~1 <c>` 输出为空。
- 每个代码改动 commit 带上锁住它的测试文件，保证中间 commit 单独 checkout 可跑测试，bisect 有意义。
- message 写为什么＋怎么验（贴可复制的验证命令），如实标注未验证部分；失败与未验证也要进 message。
- 分组顺序：仓库配置 → 依赖与构建 → 代码（＋测试）→ 文档 → 发版。

## 忽略文件

- 补缺而不重写（先读现状）。有意不加的规则写注释说明理由，否则会被「顺手补全」的人加回来。
- 典型不该忽略：临时写文件的中间后缀（希望显形好被人工发现）、被程序解析的数据文件。

## 发版

- 0.x 阶段：patch 只放 bugfix，不兼容变更走 minor；每次 bump 版本同步 tag，并跑门禁版本对账（doc_guard 第 6 项）。
- 打 tag 前先 `git tag -l` 与 `git ls-remote --tags` 查撞名（撞名常暴露版本声明与历史 tag 早已不一致）；优先附注 tag（`-a -F`）。

## 推送

- 双远程同步：origin（github）与 gitee 两远程并存；每次推送将分支与 tag 同步推送至两远程，推送前后各用 `git ls-remote` 直连两远程逐一核对 SHA 一致（D-42）。
- 只快进，不用裸 `--force`；确需重写未发布分支时仅 `--force-with-lease` 且经人裁决。
- 先推最安全的远程（本地镜像）验证连通性。
- 验证一律用 `git ls-remote` 直连远端取 SHA，不读本地 `remotes/*` 缓存。
- 提交完整性用全新 clone 到临时目录跑全套门禁来证明——漏提交必需文件会当场失败。
