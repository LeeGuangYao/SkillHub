# GY Git 内容规格

## 身份与定位

- 展示名：`GY Git`；内部名与 slug：`gy-git`。
- 版本：`2.1.2`；本次更新：2026-11-04。
- 模型升级先以代表场景验证，不绑定固定模型；skill 不自动选择或切换模型。
- 仓库 `skills/gy-git` 是唯一维护源；本机入口 `~/.agents/skills/gy-git` 保持为指向维护源的符号链接，不创建仓库外实体副本。
- `agents/openai.yaml` 保持 `allow_implicit_invocation: false`，只允许用户显式调用。

通过确定性脚本完成提交、推送和目标分支合并。普通模式一次调用 `run`；只有显式 codereview 使用 preview、完整审查和 snapshot execute。Skill Hub 只读展示这些说明，不运行 Git。

## 调用方式

CLI / IDE 使用 `$gy-git`，桌面端输入 `@gy` 后选择 `GY Git`。追加 `commit`、`push` 或 `push merge <目标分支>`，可选 `codereview`。

无操作时只显示帮助。`push merge` 缺目标时只询问目标，不默认 `develop`；`push` 已包含提交，`commit push` 规范化为 `push`，不接受独立 `merge`。

## 本次用法与语义变化

2.1.2 仅整理文档和共用审查标准，执行器、公开参数、确定性流程和安全边界保持不变。显式 codereview 复用 GY Project Review 的问题判定与证据标准；preview/snapshot/execute 仍由 GY Git 自己管理。2.1.1 的首次按需审批、30 秒等待、普通 Git 启动例外及耗时口径继续生效。

- 公开用法保持 `commit`、`push`、`push merge <target>` 和可选 `codereview`。
- 普通模式从“一次 preview 加一次 execute”改为只调用一次 `run`；不加载执行 reference，不做业务语义审查、项目测试、完整 diff 分析或临时 Git 编排。
- 用户未指定 message 时，脚本按实际路径和数量生成朴素提交说明，不虚构业务效果。
- codereview 是唯一保留 preview/execute 的路径；execute 显式携带 `--review` 和 `--expected-snapshot`，全部操作参数一致。
- snapshot 绑定逻辑状态，不绑定原始 index 缓存字节或无关 refs。
- 普通模式遇到目标远端正常前进会 fetch、重新检查并继续；codereview 的目标版本变化必须补审。
- 安全历史扫描按待发布提交和新增对象增量批量执行，既有未改 `.env` 不因出现在整棵树中被误拦。

## 普通模式

Codex 只解析 mode、target、repo、path、remote、用户明确 message 和限制，先用一句话说明操作，然后一次调用：

```text
python3 <skill-dir>/scripts/gy_git.py run --mode commit|push|push-merge --repo <repo> [--target <target>] [--path <path> ...] [--remote <remote>] [--message <message>]
```

参数作为独立参数正确转义。调用结束后只依据 JSON 做一次简短收尾，不追加 status/log/远程查询重复验证。未指定 path 时默认处理全部 staged、unstaged 和 untracked 改动；未指定 remote 时仅依据 upstream 或唯一 remote 解析，无法唯一确定则阻塞。

## 权限、等待与启动流程

普通模式只读取适用 AGENTS 和主入口；已完整加载的内容不重复读取。项目明确允许普通 Git 例外时不加载业务世界观或 using-superpowers 等额外流程；业务实现、审查、spec、冲突修复仍走项目流程，上级指令保持生效。

宿主已知 `.git` 受保护只读或所需网络受限时，首次 `exec_command` 即使用 `sandbox_permissions: "require_escalated"`，由平台审批；已明确具备权限时使用默认权限。不能先制造可预见权限失败，也不试写探测。拒绝或不可提升时停止，不修改全局权限或换工具绕过。

工具首次等待 `yield_time_ms: 30000`；外层 functions.exec 支持时可等待 60 秒，单次不超过 60 秒。窗口内完成立即返回；返回 session_id 后等同一 session，返回运行中 cell 后等同一 cell，不重复 run。只有证明尚无提交/远端副作用的意外权限失败，才按平台流程受控重试一次；已有 partial 不能盲目重跑。参数属于 Codex 工具，不加入 Python CLI。

## 规则与交付

- push 已包含提交，merge <分支> 只能跟在 push 后。
- 非 codereview 模式使用一次确定性 `run`，默认 `git add -A`。
- 只有 codereview 执行完整代码审查和必要的项目校验。
- 默认提示不预选 develop 或任何执行操作；操作由用户尾缀决定。
- 不执行强制推送、reset、clean、自动 stash、自动 amend、自动解决冲突或自动删除分支。

输出包含：执行模式与是否审查、真实修改摘要、提交 SHA 和实际推送目标、合并、恢复与最终分支、已完成步骤、未完成步骤和错误。有 timings_ms.total 时报告脚本秒数并注明“不含审批和模型处理”；缺失时不估造，不能用其替代任务总耗时。小范围任务合并重复内容，空栏目省略，未执行的验证不能声称通过。

## 参数说明

commit 仅提交；push 包含提交并推送；push merge <分支> 推送后合并并推送目标再切回；codereview 可追加至上述操作。无操作只帮助，缺少目标只问目标，不猜 develop。

## 快速执行

普通模式直接调用 `run`，无需 preview 或 execution reference。只有 codereview 调用：

```text
python3 <skill-dir>/scripts/gy_git.py preview --review --mode <mode> --repo <repo> [--target <target>] [--remote <remote>] [--path <path> ...]
python3 <skill-dir>/scripts/gy_git.py execute --review --mode <mode> --repo <repo> --expected-snapshot <snapshot> [--target <target>] [--remote <remote>] [--path <path> ...] [--message <message>]
```

两次调用的 mode、target、path、remote 和 `--review` 一致。snapshot 绑定逻辑暂存与变化内容，不绑定原始 index 缓存字节或无关 refs。

## 代码审查范围

commit 检查最终待提交内容；push 还检查待推送的本地提交；push merge 检查共同祖先起的完整源差异、目标变化及交叉影响。来源、目标、范围或相关内容变化时重新 preview 并补审，不复用旧 snapshot，也不降级为普通 run。

codereview 通过 `references/review.md` 引用 `../../gy-project-review/references/criteria.md`，共用 GY Project Review 的问题判定标准：每个发现必须给出文件行号、具体触发条件、证据与后果，核对已有防护并剔除重复项和误报，不把风格偏好或缺测试推定为缺陷。只在显式 codereview 时按需加载共用标准，不因此在普通模式预读完整业务规则或调用审查流程。不再次调用 GY Project Review 技能。Git 自有的 preview、snapshot 绑定、目标变更补审、execute 参数及安全恢复规则不被共用标准替代。

## 安全与边界

- 工作区检查本次待提交内容；历史逐提交检查实际新增、修改和重命名路径，并批量读取真正引入的对象。
- 中间提交加入后又删除的敏感内容仍会阻塞；hooks/clean filters 改变最终对象时在 push 前重新检查。
- 已发布基线中未改变的 `.env` 不因整树存在而再次阻塞。
- 首次推送、未知远端基线、浅克隆边界和无法证明的对象按保守结果处理。
- 明确远端和 refspec，不强推，不 reset/clean，不自动 stash，不 amend/rebase/squash，不自动解决冲突，不删除分支，不创建标签/PR，不跳过 hooks。

## 合并与恢复

push-merge 固定执行：push source → fetch 最新 target → switch target → ff-only 更新 → `merge --no-edit` source → push target → restore source。普通模式发现目标正常前进时重新检查后继续；codereview 目标变化时补审。source push 失败不继续；冲突时只中止脚本启动的 merge；target push 或恢复失败时保留现场并报告实际状态。

## 模型协作策略

沿用已确认上下文与授权。普通调用只用一句开始说明和一次 `run` 结果收尾；不为了生成提交信息读取业务内容或虚构业务效果。codereview 才加载审查参考和完整证据。普通 Git 可建议低推理档位，但 skill 本身不切换模型或自动修改全局配置；不承诺零思考或固定秒数完成。

## Skill Hub 同步边界

- 网站只通过后端 API 展示 `source: "manual"` 的说明，不解析或运行 SKILL.md，不新增执行、安装、编辑、确认、GitHub 或写操作类 MCP 能力。
- 预览和详情优先展示后端返回的“本地触发方式”、“本次更新”、“调用指令”和“执行与耗时”。业务内容不得在前端组件硬编码。
- 真实 skill 的 frontmatter 版本、规格版本、后端版本、默认提示和调用说明同步；测试核对后端版本与仓库源。
- 初始 Astra 迁移背景及 2.0.0 历史验证记录见 [GPT-6 Astra skill 更新](07-gpt-6-astra-skill-update.md)；当前执行契约以本规格为准。

维护与迁移说明见 [GY skills 整合指南](08-gy-skills-consolidation.md)。
