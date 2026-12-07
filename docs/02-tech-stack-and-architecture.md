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

不建议第一版拆 worker、做 GitHub 集成或构建插件市场。第一版新增的 MCP 范围仅限只读 `gy-workspace-dashboard-mcp`，并通过后端作为 MCP Client 转发调用。

## 项目结构

```text
apps/
  web/
    app/
      skills/
        page.tsx
        [skillId]/
          page.tsx
      mcp/
        page.tsx
    features/
      skills/
      mcp/
    components/
    lib/
  api/
    src/
      skills/
      categories/
      seed/
      mcp/
packages/
  shared/
    src/
      skill.ts
      api.ts
      workspace-dashboard.ts
  workspace-dashboard-mcp/
    src/
      index.ts
      workspace-tools.ts
```

第一版不要创建：

```text
runs/
findings/
github/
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
- 进入 MCP 工作台。
- 通过后端转发执行只读 MCP tool。
- 展示 loading、empty、error 状态。

前端不能：

- 硬编码技能列表。
- 假装执行 skill。
- 假装连接 MCP；`/mcp` 页面必须通过后端真实调用只读 MCP。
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
GET /api/mcp/workspace-dashboard/info
POST /api/mcp/workspace-dashboard/list-repos
POST /api/mcp/workspace-dashboard/repo-status
POST /api/mcp/workspace-dashboard/changed-files
POST /api/mcp/workspace-dashboard/summary
POST /api/mcp/workspace-dashboard/activity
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

当前允许 seed 展示本机真实 skill：

- `gy-project-review`
- `gy-code-design`
- `gy-minimal-change-plan`
- `gy-prompt-design`
- `gy-test-cases`
- `gy-git`
- `gy-push`
- `gy-weekly-report`

seed 数据只用于页面开发和只读展示。当前 `SeedStoreService` 使用内存 Map，启动时加载 `seed-data.ts`，本次同步后重启后端即可；不清空 seed，不新增数据库迁移。保留 `review`、`requirement`、`standard`（审查、需求、规范）三个分类。当前入口与退役承接见 [整合指南](08-gy-skills-consolidation.md)。

个人 skill 命名与发现约束：

- 内部名称、仓库目录和 API slug 使用 `gy-<name>`。
- Codex 与 Skill Hub 展示名使用已注册的 `GY <Name>`。
- 仓库 `skills/gy-<name>` 是唯一维护源，本机使用 `~/.agents/skills/gy-<name>` 符号链接发现。
- CLI 或 IDE 使用 `$gy-<name>`，桌面端输入 `@gy` 后选择对应展示名。八项技能均显式调用，不自动切换模型。
- 不保留无 `gy-` 前缀的旧 skill 别名。

必须满足：

- 所有 seed 数据写在后端 seed 脚本中。
- 前端不出现同一份 seed 内容。
- seed 数据带 `source: "manual"`，表示内容来自仓库内维护的本机真实 skill 文件。
- 提供清空命令。
- 文档明确后续接真实创建能力前要清空。

## API 返回示例

```json
{
  "items": [
    {
      "id": "skill_gy_project_review",
      "name": "GY Project Review",
      "slug": "gy-project-review",
      "summary": "审查本地改动或对比分支，说明业务差异与旧功能影响。",
      "category": {
        "id": "review",
        "name": "审查"
      },
      "status": "ready",
      "version": "2.0.0",
      "source": "manual",
      "updatedAt": "2026-11-04T00:00:00.000Z"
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
- MCP 转发接口能调用本地 `gy-workspace-dashboard-mcp` 并返回 JSON。

### E2E

第一版只做一条核心路径：

```text
打开 /skills -> 搜索 -> 选择技能 -> 进入详情页
打开 /mcp -> 输入工作区目录 -> 执行工作区总览 -> 展示 JSON
```

## 后续扩展顺序

1. 新建 skill。
2. 编辑 skill。
3. 导出 `SKILL.md`。
4. 辅助审查分析。
5. 更多 MCP Server 管理。
6. GitHub 或其他平台集成。

## 普通 Git 操作与业务实现的边界

纯 `$gy-git commit`、`push`、`push merge <target>` 采用 AGENTS 中的普通 Git 启动例外：只读取适用 AGENTS 和技能主入口，已完整加载的内容不重复读取，不额外加载业务架构或流程技能。按宿主已声明权限首次选择执行方式，使用 30 秒工具等待窗口，长任务等待同一次执行。

该例外不覆盖编码、codereview、需求分析、spec 实施或冲突修复；这些任务仍遵循原项目流程。平台审批、Git 安全检查与上级强制指令保持生效，skill 不自动修改全局模型或权限配置。
