# GY Requirement Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建可通过 `$gy-requirement` 使用的真实 Codex skill，在 Skill Hub 展示并通过用户级发现入口提供给本机 Codex。

**Architecture:** 仓库 `skills/gy-requirement` 是真实维护源；后端 seed 按现有 DTO 模式提供只读展示数据；现有前端通用组件自动消费新增分类和技能。本机使用 `~/.agents/skills/gy-requirement` 符号链接发现仓库源目录。

**Tech Stack:** Markdown Codex skill、YAML agent metadata、NestJS seed store、TypeScript、Vitest、pnpm workspace。

---

### Task 1: 建立失败基线

**Files:**
- Modify: `apps/api/test/skills.service.spec.ts`

- [ ] 在技能列表断言中加入第三个技能 `GY Requirement`。
- [ ] 新增 `gy-requirement` 详情断言，检查分类为 `requirement`、触发说明包含 `$gy-requirement`、流程包含“执行准备度”。
- [ ] 运行 `pnpm --filter api test -- skills.service.spec.ts`，确认测试因当前只有两个技能且找不到 `gy-requirement` 而失败。
- [ ] 使用无该 skill 的压力场景验证普通 Codex 是否会在信息不全、用户催促和已有实现压力下提前修改代码，并记录基线偏差。

### Task 2: 创建真实 skill

**Files:**
- Create: `skills/gy-requirement/SKILL.md`
- Create: `skills/gy-requirement/agents/openai.yaml`

- [ ] 运行 `init_skill.py gy-requirement --path skills`，使用界面字段 `GY Requirement`、中文短说明和包含 `$gy-requirement` 的默认提示初始化目录。
- [ ] 在 `SKILL.md` 写入合法 frontmatter，并保留用户提供的需求理解、准备度、逐步澄清、复杂度分流、实施和验证规则。
- [ ] 设置 `policy.allow_implicit_invocation: false`，保证该流程通过显式调用触发。
- [ ] 运行 `quick_validate.py skills/gy-requirement`，确认 frontmatter、名称和目录结构合法。

### Task 3: 接入 Skill Hub 后端展示

**Files:**
- Modify: `apps/api/src/seed/seed-data.ts`
- Test: `apps/api/test/skills.service.spec.ts`

- [ ] 在 `seedCategories` 新增 `{ id: "cat_requirement", name: "需求", slug: "requirement", sortOrder: 20 }`。
- [ ] 新增 `skill_gy_requirement`，名称为 `GY Requirement`，版本 `1.0.0`，来源 `manual`，并提供适用场景、输出结构、注意事项、工作步骤和详情 sections。
- [ ] 运行 `pnpm --filter api test -- skills.service.spec.ts`，确认列表、筛选、详情和清空 seed 测试通过。

### Task 4: 更新同源说明

**Files:**
- Create: `docs/03-gy-requirement-skill-spec.md`
- Modify: `docs/00-skill-hub-docs-index.md`
- Modify: `docs/seed-data.md`

- [ ] 记录 Skill Hub 只读展示、本机 Codex 执行、`$gy-requirement` 与桌面端 `@gy` 选择方式，以及不新增页面执行入口的边界。
- [ ] 在文档索引和本地 skill 清单登记仓库目录与安装目录。

### Task 5: 安装与验证

**Files:**
- Create outside repository: `~/.agents/skills/gy-requirement`

- [ ] 确认目标路径不存在后，把 `~/.agents/skills/gy-requirement` 链接到仓库 `skills/gy-requirement`。
- [ ] 校验链接目标，并通过发现入口读取 `SKILL.md`、`agents/openai.yaml`。
- [ ] 运行 `pnpm --filter api typecheck`、`pnpm --filter api test` 和 `pnpm --filter api build`。
- [ ] 查看 `git diff --check`、相关文件完整 diff 和 `git status --short`，确认无无关修改和格式问题。
