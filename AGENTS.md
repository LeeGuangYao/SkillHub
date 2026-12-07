# SkillHub 项目协作规则

## 普通 GY Git 启动例外

用户仅请求 `$gy-git commit`、`push` 或 `push merge <target>`，且未要求编码、审查、需求分析、spec 实施或冲突修复时，只读取适用 AGENTS 与 gy-git 主入口；完整加载过的内容不重复读取。此路径不额外加载业务世界观、using-superpowers 等流程技能，不触发计划、TDD、独立 review 或项目测试。

按 gy-git 的权限与等待规则执行并报告结果；平台审批、Git 安全检查及上级强制指令仍然生效。包含 `codereview` 或业务修改的混合任务不适用本例外，仍执行原有启动与项目流程。

## 项目定位

SkillHub 第一版是个人使用的技能管理 MVP，用来查看和理解个人沉淀的 Codex 工作流说明。

第一版只做：

- 技能列表。
- 技能搜索。
- 分类筛选。
- 技能只读预览。
- 技能详情页。
- 只读 MCP 工作台页面。
- 后端接口。
- 后端 MCP 转发接口。
- 后端 seed 示例数据。
- 清空 seed 示例数据。

第一版不做：

- 真实创建 `SKILL.md`。
- 导出或安装真实 skill。
- 执行审查。
- 运行技能。
- 编辑技能。
- 设置页。
- 文档页。
- 运行记录。
- 问题列表。
- GitHub 集成。
- 通用 MCP 管理器。
- 写操作类 MCP 能力。
- 团队、组织、权限。

## 工作原则

- 默认先分析，不直接改代码。
- 用户明确要求实现时，先说明依据、影响范围和方案，再修改。
- 没有证据不下结论，区分事实、推论和猜测。
- 不为了“看起来完整”添加未来功能入口；`MCP` 菜单只服务当前真实的只读 workspace dashboard 能力。
- 没有真实能力的按钮、菜单、状态、图标都不要出现。
- UI 说明文案使用中文；品牌名 `Skill Hub`、产品词 `Codex` 和已注册的 `GY ...` skill 展示名保留原始英文与大小写。

## 个人 skill 命名与发现规则

- 本项目维护的个人 skill 统一使用 `GY` 命名空间；目录名、`SKILL.md` frontmatter `name`、后端 slug 均使用 `gy-<name>`。
- Codex 与 Skill Hub 的展示名统一使用 `GY <Name>`；需要保留既有品牌大小写时按注册名称处理，例如 `GY Code Design`。
- 仓库 `skills/gy-<name>` 是唯一维护源；本机通过 `~/.agents/skills/gy-<name>` 符号链接发现，不维护仓库外实体副本。
- Codex CLI 或 IDE 使用 `$gy-<name>` 显式调用；Codex 桌面端输入 `@gy` 后选择对应的 `GY ...` skill。
- Skill Hub 后端 seed、前端测试、详情路由和项目文档必须与真实 skill 的内部名称及展示名一致。
- 不保留无 `gy-` 前缀的旧 skill 别名；分类 slug（例如 `requirement`）不属于 skill 名称，可以继续保留。
- 当前维护八项显式入口，包括 `gy-project-review`、`gy-code-design`、`gy-minimal-change-plan`、`gy-prompt-design`、`gy-test-cases`、`gy-git`、`gy-push` 和 `gy-weekly-report`。退役项、模型升级验证与回退见 `docs/08-gy-skills-consolidation.md`。

## 必读文档

开始实现前先读：

1. `CODEX_EXECUTION_PLAN.md`
2. `docs/00-skill-hub-docs-index.md`
3. `docs/01-product-scope.md`
4. `docs/02-tech-stack-and-architecture.md`
5. `docs/04-frontend-page-design.md`

前端视觉以这里为准：

```text
docs/assets/visual-v3-engineering-console-chinese-mvp.png
```

## 技术边界

推荐技术栈：

- pnpm workspace
- Turborepo
- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui 风格组件
- TanStack Query
- NestJS
- Prisma
- PostgreSQL
- Vitest
- Testing Library
- Playwright 冒烟测试

如果本地没有数据库或依赖安装受限，可以先用 SQLite 作为开发替代，但代码结构要保留未来切回 PostgreSQL 的空间。

## 数据规则

- 前端不能硬编码业务展示数据。
- 前端所有技能列表和详情内容必须来自后端接口。
- 第一版允许后端 seed 示例数据。
- seed 存储的数据必须标记真实来源：纯示例使用 `source: "seed"`，仓库内真实个人 skill 的只读映射使用 `source: "manual"`。
- 必须提供清空 seed 数据的开发接口或命令。
- 删除 seed 后，页面必须能正确展示空状态。
- 不要伪造运行记录、风险分数、GitHub、CI、PR、分支、最近活动；MCP 页面必须通过后端真实转发执行后展示结果。

## API 边界

第一版只实现：

```text
GET /api/skills
GET /api/skills/:id
GET /api/categories
POST /api/dev/seed
DELETE /api/dev/seed
GET /api/mcp/workspace-dashboard/info
POST /api/mcp/workspace-dashboard/list-repos
POST /api/mcp/workspace-dashboard/repo-status
POST /api/mcp/workspace-dashboard/changed-files
POST /api/mcp/workspace-dashboard/summary
POST /api/mcp/workspace-dashboard/activity
```

`POST /api/dev/seed` 和 `DELETE /api/dev/seed` 只能在开发环境可用。

## 前端页面边界

第一版只实现：

```text
/skills
/skills/[skillId]
/mcp
```

不要实现：

```text
/runs
/findings
/settings
/docs
/reviews
/github
```

## 验证要求

每个阶段完成后做最小验证：

- 类型检查。
- 单元测试。
- 构建。
- 关键页面人工检查。

完整实现后至少验证：

- 打开 `/skills` 能加载后端数据。
- 搜索能过滤。
- 分类能过滤。
- 点击行能更新右侧预览。
- 查看详情能进入 `/skills/[skillId]`。
- seed 清空后显示空状态。
- 接口失败时显示错误状态。
- 1024px、1280px、1440px 下布局不溢出。
