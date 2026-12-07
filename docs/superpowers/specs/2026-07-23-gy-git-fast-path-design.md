# GY Git 快速执行设计

## 目标

保持 `GY Git` 的用户调用方式不变，把非 `codereview` 的
`commit`、`push` 和 `push merge <target>` 收敛为确定性快速执行。
普通模式不再让 Codex 逐步分析和重复调用 Git；只有显式追加
`codereview` 时才执行完整代码审查和必要校验。

## 已确认的调用契约

桌面端继续输入 `@gy` 并选择 `GY Git`，CLI 或 IDE 继续使用
`$gy-git`。支持：

```text
commit
commit codereview
push
push codereview
push merge develop
push merge develop codereview
```

不新增 `fast` 参数。`push` 仍表示提交并推送；非 `codereview`
默认使用 `git add -A` 纳入当前仓库全部改动。

## 架构

在 `skills/gy-git/scripts/gy_git.py` 提供两个子命令：

```text
preview
execute
```

### preview

只读执行，不访问远程，不修改 Git 状态。一次返回：

- 仓库根目录和当前分支。
- Git 操作进行状态和冲突状态。
- staged、unstaged、untracked 文件。
- 唯一远程或当前 upstream。
- 紧凑 diff、统计和最近提交标题。
- 目标分支参数是否合法。
- 明显敏感文件或内容风险。

Codex 只基于该结果生成一至三条修改摘要和提交信息。Skill 内容已由
Codex 注入时不得重复读取 `SKILL.md`；除更高优先级规则要求外，不加载
与本次 Git 操作无关的 skill 或参考文件。

### execute

重新执行快速安全门禁，防止 preview 后状态发生变化，然后在一次授权中
完成所选操作并返回 JSON。

`commit`：

```text
preflight -> git add -A -> git commit -> verify
```

`push`：

```text
preflight -> git add -A -> git commit（有改动时）
-> git push / git push --set-upstream <remote> HEAD -> verify
```

`push-merge`：

```text
preflight -> commit -> push source -> require clean
-> switch target -> pull --ff-only -> merge source -> push target
-> switch source -> verify
```

用户明确指定文件时，脚本只暂存指定路径；否则使用 `git add -A`。

## codereview

包含 `codereview` 时先使用 preview 的完整 diff 和仓库规则执行代码审查。
审查范围保持：

- commit：当前 staged、unstaged、untracked 改动。
- push：当前改动和所有即将推送的本地提交。
- push merge：从目标与源分支合并基点开始、最终进入目标分支的完整差异。

发现可执行问题或必要校验失败时停止，不调用 execute。检查通过后仍只调用
一次 execute 完成 Git 写操作。

## 远程策略

- 有 upstream：直接执行 `git push`。
- 无 upstream 且只有一个远程：执行
  `git push --set-upstream <remote> HEAD`。
- 多个远程且未显式指定：在任何写操作前阻止并要求用户选择。
- 普通 push 不运行 `git ls-remote`、fetch、reflog 或分支基点追溯。
- 非快进、认证或网络问题由 Git push 自身拒绝；不自动 pull、rebase 或 force。

## 安全门禁

execute 在写操作前阻止：

- detached HEAD。
- 未解决冲突。
- 正在进行 merge、rebase、cherry-pick、revert 或 bisect。
- 多远程歧义。
- 无效或与源分支相同的合并目标。
- `.env`、私钥、证书等高风险路径。
- 文件内容中高置信度私钥或凭据特征。
- 有改动但没有有效提交信息。

保持禁止：

- force push。
- reset、clean、自动 stash。
- amend、rebase、squash。
- 自动解决冲突。
- 删除分支、创建标签或 PR。
- 跳过 Git hooks。

## 失败恢复

- commit 失败：停止，不推送，保留 Git 返回信息和当前暂存状态。
- source push 失败：停止，不切换目标分支。
- target fast-forward-only 更新失败：安全切回 source。
- merge 冲突：记录冲突文件，执行 `git merge --abort`，安全切回 source。
- target push 失败：不回滚本地目标分支，安全切回 source 并报告 target 本地领先。
- 恢复失败：保留现场，输出实际分支、Git 状态和人工处理要求。

## 输出协议

脚本只向 stdout 输出 JSON，Git 输出作为字段返回。退出码：

```text
0  success 或安全 no-op
2  写操作前阻止
3  已发生部分写操作后失败
```

核心字段：

```json
{
  "status": "success",
  "mode": "push",
  "source_branch": "feature/example",
  "target_branch": null,
  "changed_paths": ["src/example.ts"],
  "commit": {
    "created": true,
    "sha": "abc1234",
    "subject": "更新示例逻辑"
  },
  "source_push": {
    "pushed": true,
    "upstream": "origin/feature/example"
  },
  "target_merge": null,
  "final_branch": "feature/example",
  "worktree_clean": true,
  "timings_ms": {}
}
```

Codex 直接使用该 JSON 输出最终结果，不再执行额外 status、log、rev-list 或
rev-parse 验证。

## 性能验收

非 `codereview` 正常路径必须满足：

- 最多两次工具调用：一次 preview、一次 execute。
- 最多一次 Git 写操作授权。
- push 前不访问远程。
- 不运行项目测试或语义代码审查。
- 不重复读取完整 diff。
- 不发送阶段性提交预览、暂存成功、提交成功等中间消息。
- 脚本输出每个阶段耗时，便于后续定位 Git hook、认证或网络瓶颈。

总耗时仍受模型、授权、Git hook、认证和网络影响；脚本自身应接近原生 Git
命令耗时。

## Skill Hub 边界

Skill Hub 继续只读展示 GY Git 说明。后端 seed、前端测试和规格文档同步
快速模式含义，但不新增运行、提交、推送、合并或审查按钮。

