# SkillHub MVP Implementation Plan

> **For Codex:** 先阅读根目录 `AGENTS.md` 和本文件，再按任务顺序实现。第一版做个人版技能管理 MVP，并包含一个只读 workspace dashboard MCP。不要实现运行、编辑、设置、文档、GitHub、通用 MCP 管理、审查执行、问题列表、运行记录、`SKILL.md` 导出。

**Goal:** 构建一个真实可运行的个人版技能管理 MVP，前端展示全部来自后端接口，后端提供 seed 示例数据和清空能力，并提供只读本地多项目 MCP 工作台。

**Architecture:** 使用 TypeScript monorepo。`apps/web` 是 Next.js 前端，`apps/api` 是 NestJS 后端，`packages/shared` 放共享类型，`packages/workspace-dashboard-mcp` 放只读 MCP Server。第一版实现技能列表、技能详情、分类、seed 创建和清空，以及 `/mcp` 只读工作台。

**Tech Stack:** pnpm workspace, Turborepo, Next.js App Router, React, TypeScript, Tailwind CSS, TanStack Query, NestJS, Prisma, PostgreSQL 或开发期 SQLite, Vitest, Testing Library, Playwright smoke test.

---

## 0. 执行前确认

- [ ] 读取 `AGENTS.md`。
- [ ] 读取 `docs/01-product-scope.md`。
- [ ] 读取 `docs/02-tech-stack-and-architecture.md`。
- [ ] 读取 `docs/04-frontend-page-design.md`。
- [ ] 查看设计图 `docs/assets/visual-v3-engineering-console-chinese-mvp.png`。
- [ ] 确认第一版不实现任何禁用功能；MCP 仅限只读 workspace dashboard。

## 1. 初始化项目结构

创建：

```text
apps/web
apps/api
packages/shared
```

根目录创建：

```text
package.json
pnpm-workspace.yaml
turbo.json
tsconfig.base.json
.gitignore
.env.example
```

要求：

- 使用 TypeScript strict。
- 根目录脚本至少包含 `dev`、`build`、`lint`、`test`。
- 不创建 runs、findings、settings、docs 页面模块。

验收：

```bash
pnpm install
pnpm build
pnpm test
```

## 2. 创建共享类型

创建：

```text
packages/shared/src/skill.ts
packages/shared/src/api.ts
packages/shared/src/index.ts
packages/shared/package.json
packages/shared/tsconfig.json
```

必须包含：

```ts
export type SkillStatus = 'draft' | 'ready' | 'archived';

export type SkillSource = 'seed' | 'manual';

export interface SkillCategoryDto {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface SkillWorkflowStepDto {
  id: string;
  sortOrder: number;
  title: string;
  description: string;
}

export interface SkillSectionDto {
  id: string;
  sortOrder: number;
  title: string;
  content: string;
}

export interface SkillListItemDto {
  id: string;
  name: string;
  slug: string;
  summary: string;
  category: SkillCategoryDto;
  status: SkillStatus;
  version: string;
  source: SkillSource;
  updatedAt: string;
}

export interface SkillDetailDto extends SkillListItemDto {
  usageScenarios: string[];
  outputSummary: string[];
  notes: string[];
  workflowSteps: SkillWorkflowStepDto[];
  sections: SkillSectionDto[];
}

export interface ListResponse<T> {
  items: T[];
}
```

验收：

```bash
pnpm --filter @skillhub/shared build
```

## 3. 实现后端基础 API

创建 NestJS 应用：

```text
apps/api/src/main.ts
apps/api/src/app.module.ts
apps/api/src/skills/skills.module.ts
apps/api/src/skills/skills.controller.ts
apps/api/src/skills/skills.service.ts
apps/api/src/categories/categories.controller.ts
apps/api/src/categories/categories.service.ts
apps/api/src/dev/dev.controller.ts
apps/api/src/seed/seed-data.ts
```

第一版接口：

```text
GET /api/skills
GET /api/skills/:id
GET /api/categories
POST /api/dev/seed
DELETE /api/dev/seed
```

查询参数：

```text
GET /api/skills?keyword=审查&category=review
```

当前八项真实 skill 的只读映射（`source: "manual"`）：

- GY Project Review
- GY Code Design
- GY 最小改动方案 · gy-minimal-change-plan
- GY Prompt Design
- GY Test Cases
- GY Git
- GY Push
- GY Weekly Report

要求：

- 八项版本依次为 Project Review 2.0.0、Code Design 5.0.0、最小改动方案 3.0.0、Prompt Design 1.0.0、Test Cases 1.0.0、Git 2.1.2、Push 1.0.0 和 Weekly Report 1.0.0，均显式调用。最小改动方案先给出改动文件和关键代码，等待用户后续确认后实施。Prompt Design 生成、优化或评审提示词，不执行待处理材料中的任务。职责与退役承接见 `docs/08-gy-skills-consolidation.md`。
- 当前 SeedStoreService 为内存 Map，更新 seed-data 后重启后端即可，不清空 seed、不新增数据库迁移；保留审查、需求、规范三个分类。
- 所有 seed 数据在后端定义。
- 前端不得复制 seed 内容。
- 当前真实个人 skill 的只读映射带 `source: "manual"`。
- `POST /api/dev/seed` 和 `DELETE /api/dev/seed` 仅开发环境可用。

验收：

```bash
pnpm --filter api test
pnpm --filter api start:dev
curl http://localhost:3001/api/categories
curl http://localhost:3001/api/skills
```

## 4. 实现前端技能管理页

创建：

```text
apps/web/app/skills/page.tsx
apps/web/features/skills/api.ts
apps/web/features/skills/components/skill-shell.tsx
apps/web/features/skills/components/skill-list.tsx
apps/web/features/skills/components/skill-preview.tsx
apps/web/features/skills/components/skill-filters.tsx
apps/web/features/skills/components/skill-empty-state.tsx
apps/web/features/skills/components/skill-error-state.tsx
```

页面必须包含：

- 左侧品牌 `Skill Hub`。
- 左侧导航项 `技能`、`MCP`。
- 底部静态 `个人工作区`，不要下拉箭头。
- 主标题 `技能管理`。
- 副标题 `管理个人沉淀的 Codex 工作流说明`。
- 搜索框占位 `搜索技能`。
- 分类筛选：全部、审查、需求、规范。
- 表格列：名称、分类、状态、版本、更新时间。
- 右侧只读预览。
- `查看详情` 链接。
- 开发示例数据提示。

禁止出现：

- 运行。
- 编辑。
- 设置。
- 文档。
- GitHub。
- 通用 MCP 管理。
- 运行记录。
- 风险分数。
- 最近活动。

验收：

```bash
pnpm --filter web test
pnpm --filter web build
```

人工验证：

- `/skills` 打开正常。
- 数据来自 `GET /api/skills`。
- 搜索能过滤。
- 分类能过滤。
- 选择行后右侧预览更新。
- 清空 seed 后显示空状态。

## 5. 实现技能详情页

创建：

```text
apps/web/app/skills/[skillId]/page.tsx
apps/web/features/skills/components/skill-detail.tsx
```

页面必须包含：

- 返回 `技能管理`。
- 名称、分类、状态、版本、更新时间。
- 摘要。
- 适用场景。
- 工作流程。
- 输出结构。
- 注意事项。
- 后端 sections。

要求：

- 只读。
- 说明文案使用中文；已注册的 `GY ...` skill 名称保留原始英文与大小写。
- 页面刷新后可独立加载。
- 找不到技能时显示合理错误状态。

验收：

```bash
pnpm --filter web test
pnpm --filter web build
```

## 6. 状态与兼容性

必须实现：

- Loading。
- Empty。
- Error。
- 搜索无结果。
- 选中行。
- Hover。
- 1024px、1280px、1440px 响应式。

Playwright 冒烟路径：

```text
打开 /skills -> 搜索“GY” -> 点击“GY Project Review” -> 点击“查看详情” -> 看到详情页标题
```

验收：

```bash
pnpm lint
pnpm test
pnpm build
pnpm playwright test
```

## 7. 文档收尾

创建或更新：

```text
docs/api-contract.md
docs/seed-data.md
docs/roadmap.md
```

内容要求：

- `api-contract.md`：记录 5 个第一版接口。
- `seed-data.md`：说明 seed 只用于开发，如何创建和清空。
- `roadmap.md`：记录后续阶段，不要在第一版实现。

## 8. 完成标准

只有满足以下条件才算完成：

- 前端无业务硬编码数据。
- 后端能返回技能列表和详情。
- seed 可创建、可清空。
- 清空 seed 后页面有空状态。
- 页面没有禁用功能入口。
- 中文说明文案一致，`GY ...` skill 展示名与 Codex 注册名称一致。
- 构建和测试通过，或明确说明无法运行的原因。
