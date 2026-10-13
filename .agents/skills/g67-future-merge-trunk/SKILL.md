---
name: g67-future-merge-trunk
description: 根据用户提供的单号（如 "refs #360424 【Auto】【Future】【新体型支持 -顶点修改接口+shader 偏移修改支持】"），在 G67 Engine 的 future 分支近 3 个月提交中检索该单号对应的 commit，切到最新 trunk 新建 trunk_cxc_<short_hash> 分支，把命中的改动 squash 提交到该分支，推送并打开网页发起合并请求。适用于用户要求把 future 上某个单号的改动合入 trunk 时。
---

# G67 Future 合并到 Trunk

目标目录固定为 `G:\g67\AIClothFuture\Engine`。该目录为 Git 仓库（或其子目录），`future` 与 `trunk` 为同一仓库下的两个分支。

用户要求编写或修改本技能时，只修改技能文件；用户提供单号要求执行合并流程时，按以下步骤执行。已有授权覆盖的提交和推送无需重复询问。网页停留在待提交的合并请求表单；实际创建合并请求遵循用户的明确授权。

## 1. 解析单号输入

- 从用户消息中提取单号 `<id>` 及完整标题文本（含 `refs #<id>` 前缀、【】括号及顺序），原文保留，不要重新排版或翻译。该原文将直接用作最终提交信息的首行。
- 单号缺失、格式不清或无法确定具体数字时，向用户确认，不编造单号。

## 2. 确认仓库状态

- 读取目标目录适用的 `AGENTS.md`，确认其所属 Git 仓库根目录、`origin` 地址以及当前分支状态。目标目录可能只是仓库子目录，Git 操作使用其所属仓库。
- 记录目标仓库当前分支和 HEAD、工作区及暂存区是否干净。存在未提交的无关改动且与本次操作冲突时，停止并说明，不自动 stash 或丢弃。

## 3. 在 future 上检索命中的 commit

- 执行 `git fetch origin future:future`，更新本地 `future` 到最新，不切换当前分支。
- 计算 3 个月前的日期作为检索起点，执行：

```powershell
git log future --since="3 months ago" --grep="refs #<id>" -i --date=iso --reverse --format="%H|%ci|%s"
```

  按时间从旧到新排序（`--reverse`），记录每条命中的完整 hash、时间和 subject。
- 命中为空时停止，报告未在近 3 个月的 `future` 提交中找到该单号，不臆造 commit 或扩大时间范围；需要扩大范围时先询问用户。
- 命中结果中时间最早的一条记为基准 commit，其短 hash（`git rev-parse --short <hash>`）用于后续分支命名。
- 命中多条时，全部按时间升序记录，用于后续依次 cherry-pick；向用户简要列出命中列表（hash + subject）供核对。

## 4. 切换 trunk 并更新到最新

- 切换前确认目标仓库工作区干净，无与本次操作冲突的改动。
- 执行：

```powershell
git switch trunk
git pull --ff-only origin trunk
```

- `pull --ff-only` 失败（非快进、冲突、网络或权限问题）时保留现场并报告具体原因，不强制合并、不 reset、不加 `+` 强推更新本地 `trunk`。
- 确认当前分支为 `trunk` 并记录其 HEAD，作为创建任务分支的基点。

## 5. 从 trunk 新建任务分支

- 分支名为 `trunk_cxc_<short_hash>`，`<short_hash>` 取第 3 步中时间最早的命中 commit 的短 hash。使用 `git check-ref-format --branch` 验证分支名合法。
- 检查同名本地及远端分支；已存在时先判断是否为本任务的续作，不覆盖或重置已有分支，归属不明时询问用户。
- 在 `trunk` HEAD 上创建并切换：

```powershell
git switch -c $taskBranch
```

- 执行前确认当前分支为 `trunk`，且 HEAD 与第 4 步记录的基点一致。

## 6. 应用命中改动

- 按第 3 步记录的时间升序，对每个命中 commit 逐个执行：

```powershell
git cherry-pick -n <hash>
```

- 出现冲突时，按双方真实意图解决冲突文件，不批量选择 `ours`/`theirs`、不丢弃无关代码；解决后执行 `git add -- <已解决文件>`，再执行 `git cherry-pick --continue` 完成当前这一条，然后继续下一条命中 commit。无法判断冲突意图时列出冲突文件和待确认点，保持可恢复状态，不强行继续。
- 全部命中 commit 应用完成后，执行 `git status` 与 `git diff --cached`，核对暂存内容与命中的 `future` 改动一致，没有遗漏或多余变更。暂存为空时停止，说明改动可能已存在于 `trunk`，不制造空提交。

## 7. 提交

- 提交信息首行使用第 1 步解析出的单号原文，不改写措辞；正文列出本次合入的来源 commit（future 上的 hash 及 subject），便于追溯，例如：

```text
refs #360424 【Auto】【Future】【新体型支持 -顶点修改接口+shader 偏移修改支持】

Cherry-pick from future:
- <hash1> <subject1>
- <hash2> <subject2>
```

- 多行消息使用 UTF-8 临时文件配合 `git commit -F <文件路径>`，临时文件不进入提交，避免 PowerShell 字符转义改变消息内容。
- 提交后核对提交内容与单号格式，记录提交 SHA。

## 8. 推送并打开网页

- 确认当前分支为任务分支、第 6 步冲突已全部解决、第 7 步提交完成，执行：

```powershell
git push origin $taskBranch
```

- 不得默认 force push。推送被拒绝时检查远端变化并说明原因，不覆盖他人提交。推送成功后核对本地 HEAD 与远端任务分支一致。
- 从目标仓库 `origin` 推导对应代码托管网页，SSH 地址须转换为正确的 HTTPS 仓库地址；不可猜测私有服务的网页端口或路径。优先使用推送输出中的合并请求链接。已知 GitLab 可打开预填 source branch 为任务分支、target branch 为 `trunk` 的新建 Merge Request 页面；GitHub 可打开 `trunk...<任务分支>` 的 compare 页面。分支查询参数需 URL 编码，页面上再次核实来源和目标分支。
- 在 Windows 上使用 `Start-Process` 打开已确认的网页地址供用户操作。环境不能打开浏览器时给出可点击链接；平台未知时打开仓库分支页面，并说明选择任务分支向 `trunk` 提交。不要声称已创建合并请求，除非实际创建成功。

## 完成报告

简要报告：单号及标题、命中的 future commit 数量与 hash 列表、新建的任务分支名、squash 后的提交 SHA 与提交标题、push 状态，以及网页链接。未完成时指出停在哪一步和具体原因（如未命中 commit、冲突未解决、暂存为空等），不把仅已提交但未推送描述为完成。
