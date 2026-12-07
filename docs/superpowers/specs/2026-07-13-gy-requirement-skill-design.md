# GY Requirement Skill Design

## 目标

新增真实 Codex skill `gy-requirement`。在任何代码修改前，它先只读检查项目并输出需求理解、执行准备度和复杂度分流结果。Skill Hub 同步以只读方式展示该 skill，并把仓库目录作为唯一维护源。

## 当前实现

- 真实 skill 源文件位于 `skills/<skill-name>`，包含 `SKILL.md` 和 `agents/openai.yaml`。
- Skill Hub 通过 `apps/api/src/seed/seed-data.ts` 返回 `source: "manual"` 的技能列表和详情。
- 前端使用通用 DTO 渲染分类、列表、预览和详情，因此新增技能不需要修改前端组件。
- 本机 Codex 从 `~/.agents/skills/<skill-name>` 发现个人 skill；本项目使用指向仓库源目录的符号链接。

## 目标行为

- `$gy-requirement` 对应 `gy-requirement` skill；Codex 桌面端输入 `@gy` 后选择 `GY Requirement`。
- skill 先只读检查相关代码、文档、配置、类型、接口、测试和现有实现。
- 执行准备度不足 90% 时不修改文件，每次只问一个最高影响问题。
- 执行准备度达到 90% 且无关键未知项后，按简单任务或复杂任务分流。
- Skill Hub 新增“需求”分类和 `GY Requirement` 技能，可搜索、筛选、预览并进入详情。
- 本机发现入口为 `~/.agents/skills/gy-requirement`。

## 文件与职责

- `skills/gy-requirement/SKILL.md`：真实 skill 元数据和用户提供的完整工作流。
- `skills/gy-requirement/agents/openai.yaml`：Codex UI 名称、说明、默认调用示例和显式调用策略。
- `apps/api/src/seed/seed-data.ts`：新增“需求”分类以及 Skill Hub 展示 DTO。
- `apps/api/test/skills.service.spec.ts`：验证技能数量、分类筛选、详情和 `$gy-requirement` 触发说明。
- `docs/03-gy-requirement-skill-spec.md`：说明真实 skill、展示层和发现层边界。
- `docs/00-skill-hub-docs-index.md`、`docs/seed-data.md`：登记新 skill。

## 数据流

1. 仓库维护 `skills/gy-requirement` 作为真实源文件。
2. 后端 seed 提供适合 UI 展示的结构化摘要，标记 `source: "manual"`。
3. `/api/categories` 和 `/api/skills` 返回新增分类与技能。
4. 现有 `/skills` 页面按通用 DTO 自动显示列表、筛选、预览和详情。
5. 在 `~/.agents/skills/gy-requirement` 建立指向仓库 skill 目录的符号链接。

## 边界与风险

- 不新增运行、编辑、安装按钮或写操作接口。
- 不修改共享 DTO、公共 API、路由或现有技能行为。
- 不动态解析 `SKILL.md`，避免引入新的内容解析架构。
- 仓库 skill 与后端展示摘要存在人工同步成本；通过聚焦测试校验名称、分类和触发文本。
- CLI 和 IDE 的标准显式用法是 `$gy-requirement`；桌面端通过输入 `@gy` 选择展示名 `GY Requirement`。

## 验证

- 先运行新增后端断言并确认其因缺少 `gy-requirement` 数据而失败。
- 运行 skill 格式校验脚本。
- 运行 API 聚焦测试、API 类型检查和构建。
- 检查完整 Git diff，确认没有覆盖已有未提交改动。
- 校验 `~/.agents/skills/gy-requirement` 符号链接指向仓库源目录，并检查其中的 `SKILL.md` 和 `agents/openai.yaml`。
