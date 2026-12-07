# 执行参数与结果

这是 CLI 契约和失败恢复参考。普通 `$gy-git commit`、`push`、`push merge <target>` 已在 `SKILL.md` 中完整定义，不需要为普通调用读取本文件。

## 普通模式

将 skill-dir 和 repo 替换为真实绝对路径，所有参数作为独立参数传递：

```text
python3 <skill-dir>/scripts/gy_git.py run --mode commit --repo <repo> [--path <path> ...] [--message <message>]
python3 <skill-dir>/scripts/gy_git.py run --mode push --repo <repo> [--remote <remote>] [--path <path> ...] [--message <message>]
python3 <skill-dir>/scripts/gy_git.py run --mode push-merge --target <target> --repo <repo> [--remote <remote>] [--path <path> ...] [--message <message>]
```

一次 `run` 完成 preflight、安全扫描、必要提交和对应推送/合并。用户未指定 message 时不要由模型猜测，省略该参数；有改动时脚本只按实际路径和数量生成朴素提交说明。未指定 path 时默认 `git add -A`。未指定 remote 时由脚本依据 upstream 或唯一 remote 解析；多个 remote 无法唯一确定时阻塞，不猜测。

普通 push-merge 在运行时 fetch 最新 target。目标正常前进时，重新检查后 fast-forward 更新并继续；若 fetch 后到 push 前目标再次前进，由正常 push 拒绝，不能强推或重写历史。

## Codex 工具调用

- 普通模式只加载适用 AGENTS 和主入口；项目有明确例外时不加载业务世界观或额外流程技能。包含业务实现、审查、spec 或冲突修复时执行对应项目规则。
- 宿主已知 `.git` 只读或操作需要的网络受限时，首次命令通过平台正常提升入口执行；有 `exec_command` 的环境使用 `sandbox_permissions: "require_escalated"` 和具体 justification。已明确有权限时使用默认权限；不通过失败探测权限，不建立永久放行规则。
- 用户授权与宿主权限分别判断；审批被拒或不可提升时报告阻塞，不换工具或修改配置绕过。
- `exec_command` 使用 `yield_time_ms: 30000` 与 `max_output_tokens: 6000`，10 秒完成就立即返回，不固定 sleep 30 秒。参数属于工具，不传给 gy_git.py。
- 外层 `functions.exec` 支持时可用 `// @exec: {"yield_time_ms": 60000, "max_output_tokens": 6000}`，为审批及内层等待留出时间；不支持则遵循工具上限，单次等待不超过 60 秒。
- 返回 session_id 后用 `write_stdin` 等待该 session；外层返回运行中 cell 后用 `functions.wait` 等待该 cell。继续等待窗口 30 秒，不重启 run，也不发起额外 Git 查询。
- 正常成功只启动一次 helper。意外权限失败只有能证明无提交/远端副作用时才允许按平台规则重试一次；审批拒绝和已有 partial 不属于盲目重跑的理由。

普通操作的低推理档位只是一项用户可选设置；不通过 skill metadata 自动切换，不修改全局模型或权限配置。

## codereview 模式

只有显式 codereview 使用 preview/execute：

```text
python3 <skill-dir>/scripts/gy_git.py preview --review --mode <mode> --repo <repo> [--target <target>] [--remote <remote>] [--path <path> ...]
python3 <skill-dir>/scripts/gy_git.py execute --review --mode <mode> --repo <repo> --expected-snapshot <snapshot> [--target <target>] [--remote <remote>] [--path <path> ...] [--message <message>]
```

preview 与 execute 的 mode、target、path、remote 和 `--review` 必须相同。snapshot 绑定逻辑状态：操作参数、源 HEAD、必要 refs、逻辑暂存状态和本次变化内容；原始 index 缓存字节和无关 refs 不应使其失效。来源、目标、范围或相关内容变化时不能复用旧 token。

preview 返回 changed_paths、diff、untracked_files、unpublished_commits、review_evidence、snapshot 和限制。审查证据可使用显示预算，但安全扫描不能因此缩小；任何截断都不能视为完整审查。目标审查版本变化会阻塞 execute，必须重新 preview 并补审。

## 安全扫描

- 工作区和暂存区只检查本次准备提交的实际改动。
- 待发布历史逐提交检查新增、修改和重命名路径，批量读取真正新引入的对象；中间提交先加入再删除的敏感内容仍会被发现。
- 已发布基线中未改变的 `.env` 或其他对象不因整树存在而再次阻塞。
- hooks 或 clean filters 改变最终提交内容时，以 push 前最终对象为准重新检查。
- 首次推送、未知基线、浅克隆边界、无法完整证明的合并提交按保守结果处理；不把未知当作安全。

敏感输出必须脱敏，不能用额外命令绕过门禁读取或回显。

## 合并和结果

push-merge 固定顺序：

1. commit 并 push source。
2. fetch 指定 remote 的最新 target。
3. switch target，以 `merge --ff-only` 更新到刚 fetch 的版本。
4. `merge --no-edit` source。
5. 用明确 refspec push target。
6. restore source。

source push 失败不继续合并；合并冲突只中止脚本自己启动的 merge；target push 失败保留本地合并结果并尝试恢复 source；恢复失败则保留现场并如实报告。

JSON 结果包含 status、commit、source_push、target_merge、final_branch、worktree_clean、timings_ms 等。退出码 0 表示 success 或安全 no-op，2 表示写入前 blocked，3 表示已有步骤发生后的 partial；必须结合字段报告，不能只凭退出码假定全部回滚。

## 耗时口径

有 `timings_ms.total` 时除以 1000 得到脚本秒数，收尾注明“不含审批和模型处理”。没有该字段时不估算。任务总时间来自宿主任务时间戳；审批/调度时间只按直接证据说明，残余时间不能全部算作思考。30 秒是等待窗口，不是耗时承诺；网络、hooks 和审批仍可能让任务更久。
