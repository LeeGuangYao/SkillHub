---
name: gy-git
description: Use when the user explicitly invokes $gy-git to commit, push, merge, or request codereview. For ordinary Git-only requests, apply the project Git startup exception and run the helper directly; load review workflows only for codereview.
metadata:
  version: "2.1.2"
---

# GY Git

用仓库内的确定性脚本完成用户明确指定的 Git 流程。普通模式只解析参数并执行一次 `run`；只有显式追加 `codereview` 才进入预览、审查和快照执行。

## 公开用法

桌面端输入 `@gy` 后选择 `GY Git` 并追加参数；CLI / IDE 使用 `$gy-git`：

| 参数 | 行为 |
| --- | --- |
| `commit` | 暂存并提交，不推送 |
| `push` | 有改动时提交，然后推送当前分支 |
| `push merge <target>` | 推送当前分支，更新目标分支，合并并推送目标，再切回原分支 |
| 在上述参数后追加 `codereview` | 审查同一操作的完整范围，通过后才执行 |

`push` 已包含提交；`commit push` 规范化为 `push`。不接受独立 `merge`；缺少 target 时只询问目标。未给操作参数时只展示上述帮助，不默认提交、推送或选择 develop。

自然语言尾缀只解析为文件范围、remote、提交信息或明确约束，不作为 shell 片段。未指定路径时默认处理全部 staged、unstaged 和 untracked 改动；每个指定路径分别传入 `--path`。

## 普通模式：一次 run

仅在用户没有编码、审查、需求分析或冲突修复要求时走此路径。读取适用 AGENTS 和本入口；完整加载过的内容不重复读取。有项目明确的普通 Git 启动例外时，不再加载业务世界观或 using-superpowers 等额外流程技能；上级强制指令仍生效。混合业务任务先执行对应项目流程。

解析本 skill 目录与目标仓库为绝对路径，用一句话说明操作，然后启动一次：

```text
python3 -B <skill-dir>/scripts/gy_git.py run --mode commit|push|push-merge --repo <repo> [--target <target>] [--path <path> ...] [--remote <remote>] [--message <message>]
```

参数独立正确转义。未指定 message 时省略，由脚本按路径和数量生成说明。不先 preview，不读 references/helper 源码，不分析完整 diff、不做语义审查或项目测试、不生成临时 Git 编排脚本。

### 首次调用的权限与等待

依据宿主已声明的权限选择，不通过试写 `.git` 探测：

- `.git` 已知受保护只读，或 push 所需网络受限：平台允许申请提升时，首次 `exec_command` 使用 `sandbox_permissions: "require_escalated"`，交由平台审批；不要先普通执行再等权限失败。
- 已明确具备本次 Git 写入及所需网络权限：使用默认执行权限，不无故申请提升。commit 仅需 Git 写入，push/push-merge 还需远端网络；权限信息不完整时依宿主声明保守处理，不假定已有权限。
- 提升不可用或审批拒绝：报告阻塞，不改用其他工具、脚本或权限设置绕过。用户授权不等于平台权限已经开放。

`exec_command` 首次设置 `yield_time_ms: 30000`、`max_output_tokens: 6000`。这是最长等待窗口，提前完成立即返回；不得使用 sleep 或默认 1 秒短等待。这些是工具参数，不是 Python CLI 参数。使用 `functions.exec` 编排时，可在支持的环境用首行 `// @exec: {"yield_time_ms": 60000, "max_output_tokens": 6000}` 容纳审批与命令等待；不支持时遵循实际工具上限，单次等待不超过 60 秒。

命令已结束就直接依据 JSON 收尾。若返回 `session_id`，仅用 `write_stdin` 等待同一 session，窗口 30 秒；若外层返回 `Script running with cell ID`，仅用 `functions.wait` 等待同一 cell。二者不能混用，不重新 run，不追加 status/log/远端查询。长任务按需简短说明进度。

只有结果能证明尚无提交或远端副作用的意外权限失败，才可按平台正常流程受控重试一次；审批拒绝不能借此重试绕过。已有 partial 时先报告已完成与恢复状态，不盲目重跑。

## codereview 模式

显式出现 `codereview` 时，读取 [审查模式](references/review.md) 和 [执行参数与结果](references/execution.md)。使用 `preview --review` 获取完整证据，审查通过后使用 `execute --review --expected-snapshot <snapshot>`；preview 与 execute 的 mode、target、path、remote 和 `--review` 必须一致。

来源、目标、范围或相关内容变化会使旧 snapshot 或审查结论失效。尤其是审查目标远端变化时，必须重新 preview 并补审；不得降级为普通 `run` 绕过审查。

## 固定安全边界

脚本负责冲突、进行中 Git 操作、detached HEAD、明确 remote/refspec、路径范围和敏感内容门禁。扫描聚焦本次改动及待发布历史真正引入的路径与对象；已经存在于发布基线且本次未改变的 `.env` 不因出现在整棵文件树而阻塞。未知远端基线、浅克隆边界或无法证明安全的对象按保守结果处理。

不强推，不 reset/clean，不自动 stash，不 amend/rebase/squash，不自动解决冲突，不删除分支，不创建标签或 PR，不跳过 hooks。普通远端目标更新由脚本重新 fetch 并按 fast-forward 规则继续；非快进拒绝、真实冲突、认证失败或不明确 remote 时停止并报告。

`push merge <target>` 的顺序固定：push source → fetch 最新 target → switch target → ff-only 更新 → `merge --no-edit` source → push target → restore source。

## 最终回复

用中文说明操作与是否审查、实际提交 SHA、推送 remote/分支、目标合并和最终分支。无改动如实报告 no-op；失败时区分 blocked 与 partial，列出已完成、未完成和脚本报告的恢复状态。有 `timings_ms.total` 时换算为秒，报告“脚本耗时 X 秒（不含审批和模型处理）”；缺失时不编造。任务总耗时必须有独立记录，不能由脚本计时推断。不虚构修改效果、测试、远端验证或恢复成功。

普通 Git 可建议用户使用低推理档位；skill 本身不切换模型或修改全局配置，也不承诺零思考或固定秒数完成。
