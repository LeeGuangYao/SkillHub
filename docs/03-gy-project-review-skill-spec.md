# GY Project Review 内容规格

## 身份与定位

- 展示名：`GY Project Review`；内部名与 slug：`gy-project-review`。
- 版本：`2.0.0`；本次更新：2026-11-04。
- 仓库源：`skills/gy-project-review`；本机入口：`~/.agents/skills/gy-project-review`，保持指向仓库源的符号链接。
- 仅显式调用，不按模型自动触发或切换模型。

统一承接本地改动审查和分支对比审查。以实际代码说明功能差异、旧功能影响和有证据的缺陷；承接原 `GY Release Branch Review`，不保留旧调用别名。

## 调用方式

CLI / IDE 使用 `$gy-project-review`，桌面端输入 `@gy` 后选择 `GY Project Review`。说明要审查的文件、模块或对比分支。

- 本地模式：`$gy-project-review 审查当前未提交改动`。
- 分支模式：`$gy-project-review 对比 release，说明业务差异和旧功能影响`。
- 指定其他基准时附上分支或 ref；默认本地模式不自动扩大为分支审查。

## 本次用法与语义变化

2.0.0 将原 release 分支审查合入同一入口，本地模式继续覆盖 staged、unstaged 和相关 untracked 源码。分支模式保留完整取证：base/HEAD/merge-base SHA、源分支贡献、本地增量、目标分叉后的关联变化及未 fetch 的时效限制。共用问题判定标准；不因此合并 Git 执行流程或自动授权修复。

## 核心流程

1. **确认范围与模式**：读取适用规则、目标文件和直接依赖；保留已有改动；先区分本地审查与分支比较。
2. **固定证据**：本地模式区分暂存、未暂存和相关新文件；分支模式记录完整 ref 和 base/HEAD/merge-base SHA。
3. **追踪行为**：检查入口、数据、状态、副作用与已有防护；分支模式同时核对目标侧相关变化。
4. **复核问题**：以触发条件、文件行号、证据和后果排除误报及重复项，不以风格偏好或缺测试推定缺陷。
5. **定向验证**：按风险执行最小充分检查，不默认跑全项目构建或测试。
6. **交付**：给出结论、业务差异与旧功能影响、实际问题、验证和限制，空栏目省略。

## 本地模式

同时检查 `git diff --cached`、`git diff`、`git ls-files --others --exclude-standard` 和相关实际源码。说明工作区最终状态与只提交暂存区时的差别；初始仓库无 HEAD 时仍读取相关新增源码。生成物、依赖、缓存或二进制明确说明处理范围，不能冒充已审查代码。

## 分支模式

基准优先级为用户指定 ref、本地 `refs/heads/release`、`refs/remotes/origin/release`。验证 ref 指向 commit，并记录完整 ref、base SHA、HEAD SHA 与 merge-base SHA；本地和远端跟踪 release 都存在时比较 SHA 并说明选用依据。

- 源分支贡献：读取 `<merge-base>..<head-sha>` 的提交和差异。
- 本地增量：分别读取 staged、unstaged、相关 untracked 内容，说明它们是否进入结论。
- 目标后续变化：base 不等于 merge-base 时，检查 `<merge-base>..<base-sha>` 中有交叉影响的接口、状态、路由、数据契约和调用方。只看源分支贡献不能证明合入当前目标后兼容。
- 最终行为：结合实际文件与相关路径的最终差异，区分已提交贡献和未提交增量。

默认只读，不 fetch、不切分支、不修改 Git 状态。未 fetch 时结论只针对已读取的本地快照。缺少基准、浅克隆、无 HEAD 或无共同祖先时明确缺失证据，不伪造 merge-base，不悄悄换基准。检查期间关键 SHA 或工作区内容变化时刷新受影响结论。

## 问题与报告标准

沿入口核对正常、失败、空数据、重复操作、接口契约、权限、缓存、并发、兼容和页面状态。每个实际问题给出文件行号、触发条件、证据、具体后果及修复方向；未知业务目的标为推论或待确认。分支模式按能力解释新增、变更、删除/弱化及非行为变化，不能逐文件翻译 diff 代替业务说明。

共用标准位于 `skills/gy-project-review/references/criteria.md`，供 `GY Git codereview` 复用，但 Git 的 preview/snapshot/execute 仍由 Git 自己管理。完整报告按需读取本技能 `references/report.md`；没有发现明确问题不等于已验证最新远端或真实合并结果。

## 执行与模型边界

默认只审查；用户明确要求修复后才修改授权范围，不自行提交或推送。沿用同会话授权和可查事实，关键业务未知项才澄清。模型升级先用代表场景验证，不绑定固定模型，也不自动修改模型或权限配置。

## Skill Hub 同步边界

网站通过后端 API 展示 `source: "manual"` 的只读说明，不解析或运行 SKILL.md。frontmatter、规格、后端版本和调用说明同步；前端通用展示“本地触发方式”和“本次更新”，不硬编码内容。维护和回退见 [GY skills 整合指南](08-gy-skills-consolidation.md)。
