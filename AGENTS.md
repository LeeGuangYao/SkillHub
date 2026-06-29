# SkillHub 项目协作规则

## 项目定位

SkillHub 第一版是个人使用的技能管理 MVP，用来查看和理解个人沉淀的 Codex 工作流说明。

第一版只做：

- 技能列表。
- 技能搜索。
- 分类筛选。
- 技能只读预览。
- 技能详情页。
- 后端接口。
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
- MCP 集成。
- 团队、组织、权限。

## 工作原则

- 默认先分析，不直接改代码。
- 用户明确要求实现时，先说明依据、影响范围和方案，再修改。
- 没有证据不下结论，区分事实、推论和猜测。
- 不为了“看起来完整”添加未来功能入口。
- 没有真实能力的按钮、菜单、状态、图标都不要出现。
- UI 只使用中文，品牌名 `Skill Hub` 和产品词 `Codex` 可以保留英文。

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
- seed 数据必须带 `source: "seed"`。
- 必须提供清空 seed 数据的开发接口或命令。
- 删除 seed 后，页面必须能正确展示空状态。
- 不要伪造运行记录、风险分数、GitHub、MCP、CI、PR、分支、最近活动。

## API 边界

第一版只实现：

```text
GET /api/skills
GET /api/skills/:id
GET /api/categories
POST /api/dev/seed
DELETE /api/dev/seed
```

`POST /api/dev/seed` 和 `DELETE /api/dev/seed` 只能在开发环境可用。

## 前端页面边界

第一版只实现：

```text
/skills
/skills/[skillId]
```

不要实现：

```text
/runs
/findings
/settings
/docs
/reviews
/mcp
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

