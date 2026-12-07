# GY Release Branch Review 内容规格

> **已退役（2026-11-04）：** 本文保留整合前历史规格，不代表当前可调用入口。能力由 [GY Project Review](03-gy-project-review-skill-spec.md) 的分支对比模式 承接，旧目录、发现链接和调用别名不再保留。当前入口、迁移与回退见 [GY skills 整合指南](08-gy-skills-consolidation.md)。下文调用、版本和模型说明仅记录历史状态。

## 身份与定位

- 展示名：`GY Release Branch Review`；内部名与 slug：`gy-release-branch-review`。
- 版本：`1.1.0`；本次更新：2026-09-08。
- 主要适配：GPT-6 Astra。skill 不自动选择模型，使用前在 Codex 中选择。
- 仓库源：`skills/gy-release-branch-review`；本机入口：`~/.agents/skills/gy-release-branch-review`，保持指向仓库源的符号链接。

对比 release 分支与当前分支，解释功能差异、新增业务用途、目标后续变化与老功能回归风险。

## 调用方式

在 Codex 中选择 GPT-6 Astra；CLI / IDE 使用 $gy-release-branch-review。桌面端输入 @gy 后选择 GY Release Branch Review。 在调用后说明具体需求或文件范围。

## 本次用法与语义变化

用法：调用入口不变，默认仍对比 release，可明确指定其他基准。
语义变化：增加基准 SHA、未 fetch 状态和 release 分叉后变化的交叉检查；默认不联网、不切分支的边界保留。功能差异与业务解释仍是主要产物。

## 核心流程

1. **读取项目背景**：明确适用规则、用户范围、目标代码与必要依赖。
2. **固定对比基准**：解析基准 ref 和三个 SHA，检查本地 release 与 origin/release 是否不同。
3. **收集分支贡献**：读取 merge-base 到 HEAD 的提交和差异。
4. **纳入本地改动**：读取暂存、未提交和相关未跟踪文件，识别最终工作区行为。
5. **检查目标后续变化**：核对目标分支分叉后与本分支交叉的接口、状态和调用方。
6. **解释业务与回归**：按能力说明新增、变化、删除或弱化，以及具体旧流程影响。
7. **交付证据与限制**：输出真实问题和定向验证，说明基准时效和未验证部分。

## 规则与交付

- 默认只读，不 fetch 或切换分支。
- 默认本地 release，缺失时使用 origin/release；用户指定基准优先。
- 记录 base、HEAD、merge-base SHA，说明是否 fetch。
- 分支贡献和目标后续变化分别分析，不将 merge-base 差异等同真实合并验证。

输出包含：结论与基准 SHA、功能差异和业务解释、对目标分支旧功能的具体影响、按严重度排序的实际问题、实际验证、基准时效与其他限制。小范围任务合并重复内容，空栏目省略，未执行的验证不能声称通过。

## 对比基准

优先用户指定分支，其次 refs/heads/release，再次 refs/remotes/origin/release。记录 base/HEAD/merge-base SHA；本地与 tracking ref 不同时解释选用依据。无基准或共同祖先时明确缺失证据，不伪造完整比较。

## 审查范围

纳入已提交代码、暂存、未提交和相关未跟踪文件。merge-base 到 HEAD 用于分支贡献；merge-base 到 base 的关联变化用于评估当前目标交叉影响。

## 业务分析

按能力说明新增、变更、删除/弱化与仅文档/测试/重构；给出入口、用途、数据/状态和关键证据。业务目的只能推断时标注推论。

## 输出结构

先给结论和基准，再展示功能差异、旧功能影响、实际问题及验证限制。阻塞发布的问题在开头点明；完整结构按需读取 references/report.md。

## 模型协作策略

沿用已确认上下文与授权，用户明确要求和适用项目规则优先；能从项目证据确认的事实自行查明，低风险可逆细节自主决定，关键未知项说明影响后澄清。按实际风险选择验证，必要检查完成后不重复扩大范围，输出真实结论与限制。

## Skill Hub 同步边界

- 网站只通过后端 API 展示 `source: "manual"` 的说明，不解析或运行 SKILL.md，不新增执行、安装、编辑、确认、GitHub 或写操作类 MCP 能力。
- 预览和详情优先展示后端返回的“本地触发方式”与“本次更新”。业务内容不得在前端组件硬编码。
- 真实 skill 的 frontmatter metadata.version、规格版本、后端版本和调用说明同步更新；测试核对后端版本与仓库源。
- 本次更新总说明见 [GPT-6 Astra skill 更新](07-gpt-6-astra-skill-update.md)。
