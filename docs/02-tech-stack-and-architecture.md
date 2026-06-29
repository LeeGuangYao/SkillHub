# Skill Hub 技术栈与架构（收缩版）

## 总体建议

第一版建议仍然采用 TypeScript 全栈，但范围收紧：

- 前端：Next.js App Router + React + TypeScript + Tailwind CSS + shadcn/ui + TanStack Query
- 后端：NestJS + TypeScript
- 数据库：PostgreSQL
- ORM：Prisma
- API：REST
- 测试：Vitest + Testing Library，Playwright 只覆盖核心页面冒烟
- Monorepo：pnpm workspace + Turborepo

不建议第一版拆 worker、接 MCP、做 GitHub 集成或构建插件市场。先把技能列表和详情页做成一个真实项目。

## 项目结构

```text
apps/
  web/
    app/
      skills/
        page.tsx
        [skillId]/
          page.tsx
    features/
      skills/
    components/
    lib/
  api/
    src/
      skills/
      categories/
      seed/
packages/
  shared/
    src/
      skill.ts
      api.ts
```

第一版不要创建：

```text
runs/
findings/
github/
mcp/
settings/
```

## 前端边界

前端只负责展示和交互：

- 获取技能列表。
- 获取技能详情。
- 搜索。
- 分类筛选。
- 选中列表项显示右侧预览。
- 进入详情页。
- 展示 loading、empty、error 状态。

前端不能：

- 硬编码技能列表。
- 假装执行 skill。
- 假装连接 MCP。
- 假装有 GitHub 或审查执行。
- 在页面上保留无功能按钮。

## 后端边界

后端提供真实接口，即使数据来自 seed，也必须通过接口返回。

接口：

```text
GET /api/skills
GET /api/skills/:id
GET /api/categories
POST /api/dev/seed
DELETE /api/dev/seed
```

`POST /api/dev/seed` 和 `DELETE /api/dev/seed` 只在开发环境开放。

## 核心数据模型

### Skill

```text
Skill
- id
- name
- slug
- summary
- categoryId
- status
- version
- triggerText
- usageScenarios
- outputSummary
- notes
- source
- createdAt
- updatedAt
```

说明：

- `source` 用来标记数据来源，第一版可以是 `seed` 或 `manual`。
- 第一版没有真实创建能力，因此 `manual` 可以先预留，不必在 UI 中暴露。

### SkillCategory

```text
SkillCategory
- id
- name
- slug
- sortOrder
```

### SkillWorkflowStep

```text
SkillWorkflowStep
- id
- skillId
- sortOrder
- title
- description
```

### SkillSection

用于详情页长内容。

```text
SkillSection
- id
- skillId
- sortOrder
- title
- content
```

## 第一版 seed 数据规则

允许 seed：

- `project-review`
- `requirement-breakdown`
- `bug-analysis`
- `release-summary`

seed 数据只用于页面开发和演示。

必须满足：

- 所有 seed 数据写在后端 seed 脚本中。
- 前端不出现同一份 seed 内容。
- seed 数据带 `source: "seed"`。
- 提供清空命令。
- 文档明确后续接真实创建能力前要清空。

## API 返回示例

```json
{
  "items": [
    {
      "id": "skill_project_review",
      "name": "项目审查",
      "slug": "project-review",
      "summary": "按固定链路辅助分析项目改动风险。",
      "category": {
        "id": "review",
        "name": "审查"
      },
      "status": "draft",
      "version": "0.1.0",
      "source": "seed",
      "updatedAt": "2026-06-29T00:00:00.000Z"
    }
  ]
}
```

## 状态设计

第一版只需要：

```text
draft      草稿
ready      可使用说明
archived   已归档
```

不要出现：

```text
mcp-ready
running
completed
failed
```

这些属于后续执行和集成阶段。

## 测试策略

### 前端

- 技能列表渲染。
- 搜索过滤。
- 分类过滤。
- 选中列表项后右侧预览更新。
- 空状态。
- 接口错误状态。

### 后端

- `GET /api/skills` 返回列表。
- `GET /api/skills/:id` 返回详情。
- `GET /api/categories` 返回分类。
- seed 创建和清空。

### E2E

第一版只做一条核心路径：

```text
打开 /skills -> 搜索 -> 选择技能 -> 进入详情页
```

## 后续扩展顺序

1. 新建 skill。
2. 编辑 skill。
3. 导出 `SKILL.md`。
4. 辅助审查分析。
5. MCP 工具状态。
6. GitHub 或其他平台集成。
