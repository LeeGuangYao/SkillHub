# Skill Hub MVP Codex 执行计划（收缩版）

> 给 Codex 使用：这是第一版执行计划，实现个人版技能管理，并包含一个只读 workspace dashboard MCP。不要实现运行、编辑、设置、文档、通用 MCP 管理、GitHub、审查执行、`SKILL.md` 导出。

## Goal

构建一个真实可运行的个人版技能管理 MVP。前端所有展示数据来自后端接口，第一版使用后端 seed 示例数据支撑页面开发，并提供清空 seed 的能力。同时提供 `/mcp` 只读工作台，通过后端转发调用本地 MCP Server。

## Architecture

采用 TypeScript monorepo。`apps/web` 是 Next.js 前端，`apps/api` 是 NestJS 后端，`packages/shared` 存放共享类型，`packages/workspace-dashboard-mcp` 存放只读 MCP Server。数据库使用 PostgreSQL + Prisma。

## Tech Stack

- pnpm workspace
- Turborepo
- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query
- NestJS
- Prisma
- PostgreSQL
- Vitest
- Testing Library
- Playwright 冒烟测试

---

## 阶段 1：初始化项目

创建结构：

```text
apps/web
apps/api
packages/shared
```

要求：

- TypeScript strict。
- pnpm workspace。
- 基础 lint、format、test 命令。
- 不创建 runs、findings、github、settings 模块；MCP 只创建 workspace dashboard 相关模块。

验收：

```bash
pnpm install
pnpm lint
pnpm build
```

## 阶段 2：定义共享类型

创建：

```text
packages/shared/src/skill.ts
packages/shared/src/api.ts
packages/shared/src/index.ts
```

核心类型：

```ts
export type SkillStatus = 'draft' | 'ready' | 'archived';

export type SkillSource = 'seed' | 'manual';

export interface SkillListItem {
  id: string;
  name: string;
  slug: string;
  summary: string;
  category: {
    id: string;
    name: string;
  };
  status: SkillStatus;
  version: string;
  source: SkillSource;
  updatedAt: string;
}
```

验收：

```bash
pnpm --filter @skill-hub/shared build
```

## 当前目录维护约束（2026-11-17）

当前八项 GY 技能均显式调用。Project Review 统一本地/分支审查。Code Design 承接需求澄清和验收，所有改动等用户明确确认方案后实施。最小改动方案区分只读方案和直接实施。Prompt Design 生成、优化和评审提示词。Test Cases 根据功能或代码改动编写手工测试用例。Git 沿用既有执行器。Push 推送已有提交并打开发布选择页。Weekly Report 按项目出周报初稿或从手改稿定稿，生成可复制到邮件的正文。版本以 [整合指南](08-gy-skills-consolidation.md) 为准。

当前 SeedStoreService 使用内存 Map，本次更新 seed-data 后重启后端即可，不执行下面数据库模型阶段的迁移命令，不清空现有 seed；保留审查、需求、规范三个分类。下面阶段保留为 MVP 实现路线，不代表本次整合的必跑命令。

## 阶段 3：实现数据库模型

Prisma 模型：

- Skill
- SkillCategory
- SkillWorkflowStep
- SkillSection

不要创建：

- ReviewRun
- Finding
- Repository
- 通用 MCPTool
- GitHubIntegration

验收：

```bash
pnpm --filter api prisma validate
pnpm --filter api prisma migrate dev
```

## 阶段 4：实现后端 API

接口：

```text
GET /api/skills
GET /api/skills/:id
GET /api/categories
POST /api/dev/seed
DELETE /api/dev/seed
```

要求：

- `POST /api/dev/seed` 只在开发环境可用。
- `DELETE /api/dev/seed` 只清空 `source = seed` 的数据。
- skill 列表支持 `keyword` 和 `category` 查询参数。

验收：

```bash
curl http://localhost:3001/api/skills
curl http://localhost:3001/api/categories
```

## 阶段 5：实现技能管理页

页面：

```text
/skills
```

功能：

- 左侧有 `技能` 和 `MCP`。
- 顶部标题为 `技能管理`。
- 搜索框。
- 分类筛选。
- 技能列表。
- 右侧只读预览。
- 查看详情入口。
- seed 数据提示。

禁止出现：

```text
Run
Edit
Settings
Docs
Runs
Findings
通用 MCP 管理
GitHub
风险分数
执行记录
```

验收：

- 页面数据来自 `GET /api/skills`。
- 选中项详情来自后端列表项或详情接口。
- 搜索无结果时显示空状态。
- 接口错误时显示错误状态。

## 阶段 6：实现技能详情页

页面：

```text
/skills/[skillId]
```

功能：

- 返回技能管理。
- 展示 skill 基础信息。
- 展示后端返回的 sections。
- 展示 workflow steps。
- 全部中文。
- 只读。

不实现：

- tabs。
- 编辑。
- 运行。
- 导出。
- 执行历史。

验收：

- 页面刷新后可独立加载。
- 不依赖前端 mock。
- 不存在空引用报错。
- section 为空时有合理空状态。

## 阶段 7：前端状态和兼容性

必须覆盖：

- Loading。
- Empty。
- Error。
- 搜索无结果。
- 选中状态。
- 1024px 宽度布局。

验证：

```bash
pnpm lint
pnpm test
pnpm build
pnpm playwright test
```

手动检查：

- Chrome。
- Safari。
- Firefox。
- 1440px。
- 1280px。
- 1024px。

## 阶段 8：整理后续扩展文档

只写文档，不实现功能。

创建：

```text
docs/roadmap.md
docs/seed-data.md
docs/api-contract.md
```

内容：

- seed 数据如何清空。
- 后续如何新增真实 skill 创建。
- 后续如何导出 `SKILL.md`。
- 后续如何接入辅助审查分析。
- 后续如何接更多 MCP Server。
