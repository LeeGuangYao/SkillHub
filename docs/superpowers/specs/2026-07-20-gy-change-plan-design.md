# GY Change Plan Skill Design

## 目标

新增真实 Codex skill `gy-change-plan`。它在项目修改前只读检查相关代码与规则，结合现有实现澄清需求和未决问题，最终输出可执行的文件级修改计划。计划输出后必须停止；只有用户在同一会话的后续消息中明确授权执行，才可以进入修改阶段。

精简定位：

> 只读检查项目、澄清需求并输出可执行的修改计划；未经后续确认，不修改任何文件。

## 方案选择

采用独立的计划门禁 skill，内部名为 `gy-change-plan`，展示名为 `GY Change Plan`。

没有采用以下方案：

- 不扩展 `gy-requirement`：该 skill 会在准备度满足后按复杂度分流并可能直接实施，无法稳定表达“本轮只产出计划”的边界。
- 不命名为 `gy-implementation-plan`：该名称容易被理解为大型、完整实施任务书，也容易与通用 planning skill 重叠。

`GY Change Plan` 复用现有“需求”分类，聚焦项目修改前的分析和计划，不新增分类、页面或 API。

## 当前实现

- 仓库 `skills/gy-<name>` 是个人 skill 的唯一维护源，每个 skill 包含 `SKILL.md` 和 `agents/openai.yaml`。
- Skill Hub 后端通过 `apps/api/src/seed/seed-data.ts` 返回 `source: "manual"` 的真实 skill 只读映射。
- 前端使用通用 DTO 渲染技能列表、搜索、分类、预览和详情；新增技能不需要修改生产组件。
- 本机 Codex 从 `~/.agents/skills/gy-<name>` 发现个人 skill，本项目使用指向仓库源目录的符号链接。
- `gy-requirement` 已覆盖需求理解和执行分流；新 skill 必须通过“计划后强制停止、后续显式授权才执行”保持独立职责。

## 触发与发现

- CLI 或 IDE 显式调用：`$gy-change-plan <需求>`。
- Codex 桌面端：输入 `@gy` 后选择 `GY Change Plan`。
- `agents/openai.yaml` 设置 `policy.allow_implicit_invocation: false`，避免普通实现请求被自动拦截。
- frontmatter description 覆盖显式调用、项目修改前、只读分析和计划需求等触发语义，但不展开完整工作流。
- `agents/openai.yaml` 使用简短说明“只读检查项目、澄清需求并输出可执行修改计划”，默认提示明确 `$gy-change-plan` 和桌面端选择方式。

## Skill Hub 展示数据

- 名称：`GY Change Plan`。
- slug：`gy-change-plan`。
- 分类：`需求`（`requirement`）。
- 状态：`ready`。
- 版本：`1.0.0`。
- 来源：`manual`。
- 更新时间：`2026-07-20T00:00:00.000Z`。
- 摘要：`只读检查项目和现有实现，澄清关键问题并输出文件级修改计划；获得后续确认前不修改任何文件。`

## 会话状态与行为

### 1. 只读分析

首次调用及计划调整阶段只允许收集证据：

- 读取 `AGENTS.md`、相关项目文档、目标代码、直接依赖、类型、接口、配置和测试。
- 使用 `git status`、`git diff`、`git log`、`git show`、`rg` 等只读命令确认当前实现和改动范围。
- 优先从项目证据回答问题，不把能够自行确认的内容反问用户。
- 区分事实、推论、假设和尚未确认的信息。

此阶段禁止：

- 创建、修改、删除、移动、格式化或生成任何项目文件。
- 安装依赖、执行迁移、启动会改变项目状态的命令。
- 运行可能写入构建产物、缓存或快照的测试、构建和格式化命令。
- 提交、暂存、切换分支、拉取、推送或清理 Git 状态。

### 2. 澄清问题

存在会改变目标行为、公共契约、数据结构、权限、兼容性、范围或验收标准的关键未知项时：

1. 暂不输出最终计划。
2. 每轮只提出一个最高影响问题。
3. 说明问题会影响的文件、行为或方案选择。
4. 存在明确选项时给出简短选项与差异。
5. 用户回答后更新理解并继续只读分析。

低风险、可逆且不影响核心结果的信息可以作为明确标注的假设，不阻塞计划。

### 3. 输出计划并停止

信息足以制定可靠方案后，输出：

1. 需求结论。
2. 当前实现与关键证据。
3. 修改范围和不修改范围。
4. 已确认事项、假设及剩余疑问。
5. 按执行顺序排列的文件级修改计划。
6. 兼容性、回归和实施风险。
7. 与改动范围相称的验证计划。
8. 状态声明：`等待确认；尚未修改任何文件。`

计划必须引用真实路径、组件、方法、接口或配置；无法从项目证据确认的文件使用“候选文件”标记，不伪造实现细节。

输出计划后结束当前回复，不在同一回复中开始修改。

### 4. 后续消息分流

- 用户明确表示“确认执行”“按计划执行”“开始修改”等：解除当前计划的只读门禁，按已确认计划、项目规则和适用的实现 skill 执行。
- 用户要求修改计划或补充需求：继续保持只读，重新检查受影响证据，输出更新后的完整计划并再次停止。
- 新信息使原计划失效：指出冲突和受影响步骤，先更新计划，不沿用失效结论。
- 用户指令不能明确判断为执行授权：保持只读并请求确认。
- 执行中发现新的高影响未知项：暂停修改，说明已完成内容和冲突点，等待用户决定。

授权只适用于当前会话中最后一次已确认的计划，不扩展为对无关修改的长期授权。

## 输出约束

- 默认使用中文；代码标识符、路径、命令、API 和注册展示名保持原样。
- 结论以项目证据为依据，没有证据时明确标记推论或尚未确认。
- 计划使用短步骤，每步说明目标文件、修改内容、原因、依赖和验证方式。
- 不为了显得完整而加入未来功能、无关重构、全量测试或没有真实能力的入口。
- 不声称测试、构建或人工检查已经通过；计划阶段只描述后续需要执行的验证。

## 文件与职责

- `skills/gy-change-plan/SKILL.md`：真实 skill 的触发条件、只读门禁、澄清流程、计划契约和后续授权规则。
- `skills/gy-change-plan/agents/openai.yaml`：Codex 展示名、简短说明、默认调用示例和显式调用策略。
- `apps/api/src/seed/seed-data.ts`：新增 `GY Change Plan` 的 Skill Hub 结构化只读映射，使用“需求”分类和 `source: "manual"`。
- `apps/api/test/skills.service.spec.ts`：先以失败断言覆盖完整 slug 集合、需求分类同时包含 `gy-requirement` 和 `gy-change-plan`、新增详情及显式触发说明，再补充 seed 数据。
- `apps/web/features/skills/__tests__/skill-shell.test.tsx`：验证前端通过 API 数据显示并筛选 `GY Change Plan`，不在组件中硬编码业务数据。
- `apps/web/tests/skills-smoke.spec.ts`：新增一条 `GY Change Plan` 的搜索、选择和详情跳转路径，保留现有 `GY Project Review` 冒烟断言。
- `docs/03-gy-change-plan-skill-spec.md`：记录真实 skill、Skill Hub 展示和本机发现边界。
- `docs/00-skill-hub-docs-index.md`、`docs/01-product-scope.md`、`docs/02-tech-stack-and-architecture.md`、`CODEX_EXECUTION_PLAN.md`、`docs/seed-data.md`：在现有真实 skill 清单和说明中登记新 skill。
- `~/.agents/skills/gy-change-plan`：指向仓库 `skills/gy-change-plan` 的本机发现符号链接，不保存仓库外实体副本。

## 数据流

1. 仓库维护 `skills/gy-change-plan` 作为真实源文件。
2. 后端 seed 提供适合 UI 展示的结构化摘要，标记 `source: "manual"`。
3. 现有 `/api/categories` 和 `/api/skills` 返回新增 skill；分类仍使用现有 `requirement`。
4. 现有 `/skills` 和 `/skills/[skillId]` 页面通过通用 DTO 自动显示列表、筛选、预览和详情。
5. `~/.agents/skills/gy-change-plan` 链接到仓库源目录，使 Codex 能真实发现和显式调用该 skill。

## 验证策略

### Skill 行为验证

- 在创建 skill 前运行不加载新 skill 的基线压力场景，记录代理是否会在同一回复直接修改、跳过问题或给出无文件依据的计划。
- 创建 skill 后用相同场景验证：只读检查、关键问题逐轮澄清、文件级计划、计划后停止。
- 增加后续消息场景，分别验证“确认执行”“修改计划”“模糊继续”三种分流。
- 使用 `skill-creator` 的 `quick_validate.py` 校验目录名和 frontmatter，检查 `agents/openai.yaml` 与 skill 内容一致。

### 项目验证

- 先新增聚焦后端和前端断言并确认因缺少 `gy-change-plan` 数据而失败。
- 补充真实 skill 和 seed 映射后，运行相关 API、Web 单元测试。
- 运行 API 与 Web 的局部类型检查；仅在项目规则或用户明确要求时运行更大范围构建。
- 检查完整 diff，确认没有覆盖当前工作区已有未提交改动。
- 校验本机符号链接的目标，并通过链接读取 `SKILL.md` 和 `agents/openai.yaml`。

## 完成标准

- 仓库存在规范有效的 `skills/gy-change-plan`，且 Codex 可通过本机符号链接发现。
- 首次调用和计划调整阶段不修改项目；计划输出后当前回复立即停止。
- 同一会话只有在用户明确授权后才允许按最后一版计划执行。
- Skill Hub 后端返回 `GY Change Plan`，前端可搜索、按“需求”分类筛选、预览并进入详情。
- 前端不新增硬编码技能数据，不新增页面、按钮、写接口或未来功能入口。
- 真实 skill、后端展示摘要、测试和项目文档中的内部名、展示名、调用方式及边界一致。
