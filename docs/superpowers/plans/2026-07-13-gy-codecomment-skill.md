# GY codeComment Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建可通过 `$gy-codecomment` 使用的真实 Codex skill，在 Skill Hub 中同步展示，并按 `gy-requirement` 的现有方式提供给本机 Codex。

**Architecture:** 仓库 `skills/gy-codecomment` 是真实维护源，内部名称为 `gy-codecomment`，桌面端 UI 名称为 `GY codeComment`；后端 seed 继续提供结构化只读 DTO，现有前端通用页面直接消费。本机通过 `~/.agents/skills/gy-codecomment` 符号链接发现仓库源目录。

**Tech Stack:** Markdown Agent Skill、YAML UI metadata、NestJS seed store、TypeScript、Vitest、pnpm workspace。

**Worktree note:** 当前目标文件包含用户未提交改动，本计划在当前工作区做精确增量修改，不创建会丢失这些上下文的新 worktree。实现阶段不提交与用户改动重叠的文件。

---

### Task 1: 为后端展示行为建立失败测试

**Files:**

- Modify: `apps/api/test/skills.service.spec.ts`
- Test: `apps/api/test/skills.service.spec.ts`

- [ ] **Step 1: 更新技能列表断言**

把技能总数和名称断言改为：

```ts
expect(result.items).toHaveLength(4);
expect(result.items.map((skill) => skill.name)).toEqual([
  "GY Project Review",
  "GY Release Branch Review",
  "GY Requirement",
  "GY codeComment"
]);
```

- [ ] **Step 2: 新增 gy-codecomment 详情测试**

```ts
it("filters the code comment skill by keyword and standard category", () => {
  const result = service.findAll({ keyword: "注释", category: "standard" });

  expect(result.items).toHaveLength(1);
  expect(result.items[0]?.slug).toBe("gy-codecomment");
});

it("returns the code comment skill with explicit mention and behavior guards", () => {
  const detail = service.findOne("gy-codecomment");

  expect(detail.name).toBe("GY codeComment");
  expect(detail.category.slug).toBe("standard");
  expect(detail.summary).toContain("不改变现有业务逻辑");
  expect(detail.workflowSteps.map((step) => step.title)).toContain(
    "筛选必要注释"
  );
  expect(
    detail.sections.some((section) =>
      section.content.includes("$gy-codecomment")
    )
  ).toBe(true);
  expect(detail.outputSummary).toEqual([
    "修改文件",
    "关键注释",
    "命名优化",
    "未添加注释的代码及原因",
    "需要人工确认的代码"
  ]);
});
```

- [ ] **Step 3: 运行聚焦测试并确认 RED**

Run:

```bash
pnpm --filter api test -- skills.service.spec.ts
```

Expected: FAIL。列表实际数量仍为 3，且 `service.findOne("gy-codecomment")` 找不到 skill。

### Task 2: 创建并校验真实 gy-codecomment Skill

**Files:**

- Create: `skills/gy-codecomment/SKILL.md`
- Create: `skills/gy-codecomment/agents/openai.yaml`

- [ ] **Step 1: 记录真实 RED 基线**

确认并记录以下已复现事实：

```text
用户在 Codex 中找不到 GY codeComment。
~/.agents/skills/gy-codecomment 当前不存在。
仓库 skills/gy-codecomment 当前不存在。
```

这是部署发现链路的 RED 基线。当前会话明确禁止主动分派子代理，因此不另行启动代理压力场景；行为规则通过用户提供的完整规范、静态审查、格式校验和安装后的真实 Mention 验证覆盖。

- [ ] **Step 2: 使用官方初始化脚本创建目录**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/init_skill.py gy-codecomment --path skills \
  --interface 'display_name=GY codeComment' \
  --interface 'short_description=检查本次代码改动并补充准确、必要的业务注释' \
  --interface 'default_prompt=Use $gy-codecomment 检查本次新增和修改的代码并补充必要注释；在 Codex 桌面端输入 @gy 后选择 GY codeComment。'
```

Expected: 创建 `skills/gy-codecomment/SKILL.md` 和 `skills/gy-codecomment/agents/openai.yaml`，不创建不需要的 resources。

- [ ] **Step 3: 写入 SKILL.md 的真实工作流**

使用以下完整结构替换初始化占位内容：

```md
---
name: gy-codecomment
description: Use when the user explicitly invokes @gy-codecomment or $gy-codecomment to inspect code added or modified in the current change and add only necessary comments without changing existing business logic, runtime behavior, interfaces, execution order, return values, or code structure.
---

# GY codeComment：新增代码注释规范

检查本次新增和修改的代码，只补充能够帮助后续开发者理解业务原因、特殊规则、边界条件和影响范围的必要注释。

## 不可破坏的边界

- 不改变业务逻辑、运行结果、接口参数、执行顺序、返回值和代码结构。
- 不处理与本次改动无关的历史代码。
- 不通过注释掩盖不清晰命名；含义能够由当前代码证据确认时，优先重命名并同步引用。
- 无法确认真实业务含义时不编造注释，把疑问放入最终输出。
- 保持项目现有注释语言、格式和代码风格。

## 执行流程

1. 读取 `AGENTS.md` 和目标文件直接适用的项目规则。
2. 运行 `git status`、`git diff --stat`、`git diff` 和 `git diff --cached`，确定本次新增、修改和暂存代码。
3. 只读取与本次改动直接相关的未跟踪代码和直接依赖。
4. 先识别代码解决的业务问题、实现原因、特殊规则、边界和影响范围，再决定是否需要注释。
5. 沿用项目现有 JSDoc、TSDoc 或同类格式，为复杂方法、公共方法、工具方法和核心业务方法补充准确说明。
6. 在复杂条件、数据转换、异步流程、状态流转、权限、兼容、降级、缓存、轮询、重试和特殊端处理的关键步骤前解释业务目的。
7. 修改后复查 diff，删除过多、重复、过时、模糊或与代码不一致的注释。
8. 运行与改动范围相称的最小验证，并如实报告未运行的验证。

## 注释判断规则

### 需要注释

- 变量承载特殊业务状态、接口约定、状态码或后续关键作用。
- 值的来源复杂，命名无法完整表达。
- 布尔判断包含特殊业务含义。
- 方法包含关键参数、返回约定、边界、异常或副作用。
- 多层条件、复杂转换、多步骤异步、状态流转、权限、兼容、降级、缓存、轮询、定时器或重试。
- 特殊逻辑容易被误删、误改，且当前代码证据能够说明其存在原因。

### 通常不需要注释

- 普通变量赋值和简单函数调用。
- 常规 `if` 判断和明确的数组遍历。
- 常规表单赋值。
- 命名已经清晰的计算属性、方法和直接可读操作。

### 禁止的注释

- 逐行翻译代码，例如“定义变量”“判断是否为空”“遍历列表”“返回结果”。
- 重复变量名或方法名已经表达的信息。
- “处理数据”“执行逻辑”“进行判断”等模糊描述。
- 与实际逻辑不一致、已经过时或无法确认的说明。
- 为增加数量而添加的注释。

## 完成后输出

严格输出：

1. 修改了哪些文件。
2. 添加了哪些关键注释。
3. 优化了哪些变量名或方法名。
4. 哪些代码没有添加注释，以及不添加的原因。
5. 是否存在无法确认业务含义、需要人工确认的代码。
```

- [ ] **Step 4: 固定桌面端 Mention 元数据**

`skills/gy-codecomment/agents/openai.yaml` 应为：

```yaml
interface:
  display_name: "GY codeComment"
  short_description: "检查本次代码改动并补充准确、必要的业务注释"
  default_prompt: "Use $gy-codecomment 检查本次新增和修改的代码并补充必要注释；在 Codex 桌面端输入 @gy 后选择 GY codeComment。"

policy:
  allow_implicit_invocation: false
```

- [ ] **Step 5: 校验真实 Skill**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/gy-codecomment
```

Expected: `Skill is valid!`

### Task 3: 把真实 Skill 接入后端只读数据

**Files:**

- Modify: `apps/api/src/seed/seed-data.ts`
- Test: `apps/api/test/skills.service.spec.ts`

- [ ] **Step 1: 新增规范分类并保护分类引用**

在 `seedCategories` 末尾增加：

```ts
{
  id: "cat_standard",
  name: "规范",
  slug: "standard",
  sortOrder: 30
}
```

分类引用改为：

```ts
const [reviewCategory, requirementCategory, standardCategory] = seedCategories;

if (!reviewCategory || !requirementCategory || !standardCategory) {
  throw new Error("Skill categories are incomplete.");
}
```

- [ ] **Step 2: 新增结构化 gy-codecomment 数据**

在 `seedSkills` 末尾增加：

```ts
{
  id: "skill_gy_codecomment",
  name: "GY codeComment",
  slug: "gy-codecomment",
  summary: "检查本次新增和修改的代码，在不改变现有业务逻辑、运行结果和代码结构的前提下补充必要注释。",
  category: standardCategory,
  status: "ready",
  version: "1.0.0",
  source: "manual",
  updatedAt: "2026-07-15T00:00:00.000Z",
  usageScenarios: [
    "使用 $gy-codecomment 检查本次新增和修改的代码",
    "复杂业务逻辑缺少实现原因、边界条件或兼容说明",
    "公共方法、工具方法或核心业务方法需要准确的结构化注释",
    "提交前需要清理重复、无效或与代码不一致的注释"
  ],
  outputSummary: [
    "修改文件",
    "关键注释",
    "命名优化",
    "未添加注释的代码及原因",
    "需要人工确认的代码"
  ],
  notes: [
    "只检查本次新增和修改的代码",
    "不改变业务逻辑、接口参数、执行顺序、返回结果和代码结构",
    "优先解释为什么这样实现，不逐行翻译代码",
    "无法确认真实业务含义时不编造注释"
  ],
  workflowSteps: [
    { id: "gy-codecomment-step-1", sortOrder: 1, title: "确认改动范围", description: "读取项目规则和 Git 改动，只定位本次新增、修改、暂存及直接相关的未跟踪代码。" },
    { id: "gy-codecomment-step-2", sortOrder: 2, title: "理解业务原因", description: "结合目标文件和直接依赖确认业务问题、实现原因、特殊规则、边界和影响范围。" },
    { id: "gy-codecomment-step-3", sortOrder: 3, title: "筛选必要注释", description: "只为命名无法完整表达且确实影响维护判断的逻辑选择注释位置。" },
    { id: "gy-codecomment-step-4", sortOrder: 4, title: "补充准确注释", description: "沿用项目格式解释为什么这样实现，不重复代码表面行为。" },
    { id: "gy-codecomment-step-5", sortOrder: 5, title: "复查并验证", description: "删除过多、重复或不准确的注释，检查 diff 并运行范围相称的最小验证。" },
    { id: "gy-codecomment-step-6", sortOrder: 6, title: "输出修改结果", description: "按修改文件、关键注释、命名优化、未注释原因和人工确认项输出结果。" }
  ],
  sections: [
    { id: "gy-codecomment-section-overview", sortOrder: 1, title: "概览", content: "GY codeComment 用于检查本次新增和修改的代码，只补充能够解释业务原因、特殊规则、边界条件和影响范围的必要注释。Skill Hub 只展示说明，真实修改由本机 Codex skill 执行。" },
    { id: "gy-codecomment-section-trigger", sortOrder: 2, title: "本地触发方式", content: "在 Codex CLI 或 IDE 中使用 $gy-codecomment；在 Codex 桌面端输入 @gy 后选择 GY codeComment。" },
    { id: "gy-codecomment-section-scope", sortOrder: 3, title: "检查范围", content: "默认通过 git status、git diff --stat、git diff 和 git diff --cached 只检查本次新增、修改和暂存代码，并读取直接相关的未跟踪代码。" },
    { id: "gy-codecomment-section-rules", sortOrder: 4, title: "注释规则", content: "优先解释为什么这样实现、特殊业务规则、边界条件、兼容逻辑和影响范围；不为普通赋值、常规判断、简单遍历和清晰命名添加重复注释。" },
    { id: "gy-codecomment-section-guards", sortOrder: 5, title: "行为保护", content: "不得改变业务逻辑、运行结果、接口参数、执行顺序、返回结果和代码结构。无法确认业务含义时不得编造注释。" },
    { id: "gy-codecomment-section-output", sortOrder: 6, title: "输出结构", content: "完成后输出修改文件、关键注释、命名优化、未添加注释的代码及原因，以及需要人工确认的代码。" }
  ]
}
```

- [ ] **Step 3: 运行聚焦测试并确认 GREEN**

Run:

```bash
pnpm --filter api test -- skills.service.spec.ts
```

Expected: PASS，原有三个 skill、过滤、详情和清空行为继续通过。

### Task 4: 同步产品文档

**Files:**

- Create: `docs/03-gy-codecomment-skill-spec.md`
- Modify: `docs/00-skill-hub-docs-index.md`
- Modify: `docs/02-tech-stack-and-architecture.md`
- Modify: `docs/seed-data.md`

- [ ] **Step 1: 新增 GY codeComment 规格文档**

创建以下完整内容：

```md
# GY codeComment Skill 规格

`gy-codecomment` 是仓库内维护的真实 Codex skill。Skill Hub 只读展示用途、流程、输出和注意事项，不执行代码修改。

## 文件与调用方式

- 仓库源文件：`skills/gy-codecomment`
- 本机发现入口：`~/.agents/skills/gy-codecomment`
- 桌面端：输入 `@gy` 后选择 `GY codeComment`
- 标准 Skill 名称：`gy-codecomment`
- CLI / IDE 显式调用：`$gy-codecomment`

## 检查范围

该 skill 只检查本次新增和修改的代码：

1. 读取当前项目的 `AGENTS.md` 和目标文件直接适用的规则。
2. 通过 `git status`、`git diff --stat`、`git diff` 和 `git diff --cached` 确认新增、修改和暂存代码。
3. 只读取与本次改动直接相关的未跟踪代码和直接依赖。
4. 用户指定文件或范围时优先使用该范围，不扩展处理无关历史代码。

## 注释目标

注释优先解释：

- 代码解决的业务问题。
- 为什么需要这样实现。
- 特殊业务规则、接口约定、边界条件、兼容和降级逻辑。
- 修改该逻辑可能影响的页面、组件、接口、状态、缓存和上下游功能。

## 添加规则

- 变量承载特殊状态、业务约定、状态码、复杂来源或后续关键作用时添加注释。
- 复杂方法说明职责、关键参数、返回值、业务规则、边界、异常和副作用。
- 公共方法、工具方法和核心业务方法沿用项目现有 JSDoc、TSDoc 或同类格式。
- 多层条件、复杂转换、异步流程、状态流转、权限、兼容、降级、缓存、轮询、定时器和重试只在关键步骤前解释业务目的。
- 普通赋值、简单调用、常规判断、明确遍历、常规表单赋值和清晰命名通常不添加注释。

## 禁止规则

- 不逐行翻译代码，不添加“定义变量”“判断是否为空”“遍历列表”“返回结果”等注释。
- 不重复命名已经表达的信息，不使用“处理数据”“执行逻辑”等模糊描述。
- 不添加与实际逻辑不一致、已经过时或无法确认的注释。
- 不为了增加数量添加注释，不用注释掩盖不清晰命名。

## 行为保护

- 不改变业务逻辑、运行结果、接口参数、执行顺序、返回结果和代码结构。
- 不进行无关重构、格式化或历史代码清理。
- 只有在含义能够由当前代码证据确认时才允许优化变量名或方法名，并同步全部引用。
- 无法确认业务含义时不编造注释，并在最终输出中列为人工确认项。
- 完成后删除过多、重复、过时、模糊或与代码不一致的注释。

## 完成后输出

1. 修改了哪些文件。
2. 添加了哪些关键注释。
3. 优化了哪些变量名或方法名。
4. 哪些代码没有添加注释，以及不添加的原因。
5. 是否存在无法确认业务含义、需要人工确认的代码。

## Skill Hub 边界

Skill Hub 通过后端 seed 返回 `source: "manual"` 的结构化说明，页面只提供列表、搜索、分类筛选、预览和详情。页面不安装、不编辑、不运行该 skill，也不解析 `SKILL.md`。

## 同步规则

- `skills/gy-codecomment` 是版本管理源。
- `~/.agents/skills/gy-codecomment` 是指向版本管理源的发现入口。
- 后端 seed 摘要必须与真实 `SKILL.md` 的核心规则一致。
- 每次更新后比较仓库源文件和安装副本。
```

- [ ] **Step 2: 更新文档索引和本地清单**

在 `docs/00-skill-hub-docs-index.md` 的 Skill 文档列表中加入：

```md
6. `03-gy-codecomment-skill-spec.md`
   - `GY codeComment` 本机真实 skill 与 Skill Hub 只读展示内容规格。
```

后续序号顺延。

在 `docs/02-tech-stack-and-architecture.md` 的真实 skill 清单加入：

```md
- `gy-codecomment`
```

在 `docs/seed-data.md` 同步加入：

```md
- `GY codeComment`：`gy-codecomment`（Codex 桌面端输入 `@gy` 后选择）
```

并分别登记 `skills/gy-codecomment` 与 `~/.agents/skills/gy-codecomment`。

- [ ] **Step 3: 检查文档与真实 Skill 一致性**

Run:

```bash
rg -n "gy-codecomment|GY codeComment|\$gy-codecomment" skills/gy-codecomment docs/03-gy-codecomment-skill-spec.md docs/00-skill-hub-docs-index.md docs/02-tech-stack-and-architecture.md docs/seed-data.md
```

Expected: 所有位置使用内部名称 `gy-codecomment` 和展示名 `GY codeComment`，不存在旧的无前缀命令。

### Task 5: 安装本机 Skill 并完成验证

**Files:**

- Create outside repository: `~/.agents/skills/gy-codecomment`
- Verify: `skills/gy-codecomment/SKILL.md`
- Verify: `skills/gy-codecomment/agents/openai.yaml`
- Verify: `apps/api/src/seed/seed-data.ts`
- Verify: `apps/api/test/skills.service.spec.ts`

- [ ] **Step 1: 确认目标不存在后复制实体目录**

Run:

```bash
test ! -e /Users/liguangyao/.agents/skills/gy-codecomment
ln -s /Users/liguangyao/Desktop/ai/SkillHub/skills/gy-codecomment /Users/liguangyao/.agents/skills/gy-codecomment
```

Expected: 本机安装目录创建成功，不覆盖已有 Skill。

- [ ] **Step 2: 对比仓库源文件和安装副本**

Run:

```bash
test "$(readlink /Users/liguangyao/.agents/skills/gy-codecomment)" = "/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-codecomment"
```

Expected: 无输出，退出码为 0。

- [ ] **Step 3: 验证本机 Mention 能力和元数据**

Run:

```bash
rg -n 'display_name: "GY codeComment"|\$gy-codecomment|allow_implicit_invocation: false' /Users/liguangyao/.agents/skills/gy-codecomment
```

Expected: 发现入口可读取 `GY codeComment`、`$gy-codecomment` 和显式调用策略。若当前任务列表未刷新，重新打开任务或重启 Codex 后输入 `@gy` 并选择 `GY codeComment`。

- [ ] **Step 4: 运行项目最小验证**

Run:

```bash
pnpm --filter api test -- skills.service.spec.ts
pnpm --filter api typecheck
pnpm --filter api build
git diff --check -- apps/api/src/seed/seed-data.ts apps/api/test/skills.service.spec.ts docs/00-skill-hub-docs-index.md docs/02-tech-stack-and-architecture.md docs/03-gy-codecomment-skill-spec.md docs/seed-data.md skills/gy-codecomment
```

Expected: 测试、类型检查和构建通过，diff 无空白错误。

- [ ] **Step 5: 最终检查页面数据链路**

确认 `SkillsService.findAll({ category: "standard" })` 只返回 `gy-codecomment`，`findOne("gy-codecomment")` 返回完整详情。现有前端不新增硬编码数据、安装按钮、编辑按钮或运行入口。
