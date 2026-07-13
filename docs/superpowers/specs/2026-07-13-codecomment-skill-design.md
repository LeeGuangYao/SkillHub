# codeComment Skill 设计

## 目标

新增真实 Codex skill `codecomment`，用于检查本次新增和修改的代码，并在不改变业务逻辑、运行结果、接口、执行顺序和代码结构的前提下补充必要注释。该 skill 同步作为 Skill Hub 的只读展示数据，并按本机已工作的 `@requirement` 注册方式安装；内部名称保持 Skill 规范要求的小写格式，Codex 桌面端通过 UI 名称 `codeComment` 提供 `@codeComment` Mention。

## 已确认依据

- 仓库中的 `skills/requirement` 与本机 `~/.codex/skills/requirement` 内容一致，本机目录是实体安装副本。
- `requirement` 的 `SKILL.md` description 同时声明 `@requirement` 和 `$requirement`。
- `requirement` 的 `agents/openai.yaml` 默认提示明确包含 `@requirement`，并设置 `allow_implicit_invocation: false`。
- 当前本机 Codex CLI 版本为 `0.144.1`，`mentions_v2` 功能处于 `stable true`，用户已确认 `@requirement` 可以在 Codex 中使用。
- `~/.codex/skills/codecomment` 当前不存在，因此 `@codeComment` 尚未出现在 Mention 列表中。

## 方案选择

采用现有 `requirement` 的同构方案：仓库维护真实 skill 源文件，后端维护适合页面展示的结构化只读数据，本机安装实体副本。

不采用以下方案：

- 不让后端运行时解析 `SKILL.md`，避免引入超出 MVP 范围的解析、映射和错误处理架构。
- 不在前端硬编码 skill 内容，继续由后端接口提供全部业务展示数据。
- 不改成仅在仓库 `.agents/skills` 下发现，因为用户要求与本机 `@requirement` 保持相同的全局使用方式。
- 不新增 Skill Hub 页面内的安装、编辑或运行入口。

## 真实 Skill

### 文件结构

```text
skills/codecomment/
  SKILL.md
  agents/
    openai.yaml
```

`SKILL.md` 使用合法 frontmatter：

- `name: codecomment`
- `description` 只覆盖用户显式使用 `@codeComment` 或 `$codecomment`，并包含“检查本次新增和修改代码、补充必要注释、不改变现有行为”等触发条件。

`agents/openai.yaml` 与 `requirement` 保持同一结构：

- `display_name: codeComment`
- 中文 `short_description`
- `default_prompt` 同时说明 `$codecomment` 和 `@codeComment`
- `allow_implicit_invocation: false`

### 检查范围

skill 默认只处理本次改动：

1. 读取当前项目的 `AGENTS.md` 和与目标文件直接相关的项目规则。
2. 通过 `git status`、`git diff --stat`、`git diff` 和 `git diff --cached` 确认新增、修改和暂存代码。
3. 对与本次改动直接相关的未跟踪代码读取真实内容；不扩展到无关历史代码。
4. 用户明确指定文件或范围时，以用户范围为优先，同时只补充理解该范围所需的直接依赖。

### 注释决策

优先补充以下信息：

- 代码解决的业务问题。
- 为什么必须这样实现。
- 特殊业务规则、接口约定、边界条件、兼容或降级逻辑。
- 修改该逻辑可能影响的页面、组件、接口、状态、缓存或上下游功能。

不为普通赋值、常规判断、简单遍历、清晰函数调用和已经由命名完整表达的逻辑添加注释。复杂方法、公共方法、工具方法和核心业务方法沿用项目现有 JSDoc、TSDoc 或同类格式；复杂流程只在关键步骤前解释业务目的，不逐行翻译代码。

### 行为保护

- 不改变业务逻辑、接口参数、执行顺序、返回结果和代码结构。
- 不进行无关重构、格式化或历史代码清理。
- 明显不清晰的变量名或方法名只有在含义可由当前代码证据确定时才允许重命名，并同步更新全部引用。
- 无法确认真实业务含义时不编造注释，保留代码并把疑问放入最终输出。
- 完成后复查注释是否过多、重复、过时或与代码不一致。

### 最终输出

skill 完成修改后固定输出：

1. 修改了哪些文件。
2. 添加了哪些关键注释。
3. 优化了哪些变量名或方法名。
4. 哪些代码没有添加注释，以及不添加的原因。
5. 是否存在无法确认业务含义、需要人工确认的代码。

## Skill Hub 展示

后端 `apps/api/src/seed/seed-data.ts` 新增：

- 分类：`规范`，slug 为 `standard`。
- skill：`代码注释`，slug 为 `codecomment`，版本 `1.0.0`，来源 `manual`。
- 适用场景、工作步骤、输出结构、注意事项和详情 sections 与真实 `SKILL.md` 的核心规则保持一致。
- 本地触发方式明确展示 `@codeComment`，同时保留 `$codecomment`。

现有 `/skills` 和 `/skills/[skillId]` 使用通用 DTO 和后端接口，不需要新增前端业务组件。新增分类和 skill 后，列表、搜索、分类筛选、右侧预览和详情页会自动展示。

## 安装与发现

仓库源文件完成并通过校验后，复制到：

```text
~/.codex/skills/codecomment
```

安装方式与 `requirement` 一致，目标目录是实体副本。安装后比较以下文件，确保仓库与本机内容一致：

```text
SKILL.md
agents/openai.yaml
```

Codex 应自动检测 Skill 变化；如果当前任务的 Mention 列表未刷新，则重新打开任务或重启 Codex 后验证 `@codeComment`。

## 影响文件

- 新增 `skills/codecomment/SKILL.md`。
- 新增 `skills/codecomment/agents/openai.yaml`。
- 修改 `apps/api/src/seed/seed-data.ts`。
- 修改 `apps/api/test/skills.service.spec.ts`。
- 新增 `docs/03-codecomment-skill-spec.md`。
- 修改 `docs/00-skill-hub-docs-index.md`。
- 修改 `docs/02-tech-stack-and-architecture.md`。
- 修改 `docs/seed-data.md`。
- 安装仓库外副本 `~/.codex/skills/codecomment`。

## 验证

- 先在后端测试中新增失败断言，验证 skill 数量、`standard` 分类筛选、`codecomment` 详情和 `@codeComment` 展示文本。
- 运行 `init_skill.py` 初始化真实 skill，并运行 `quick_validate.py` 校验目录、名称和 frontmatter。
- 运行后端聚焦测试，确认列表、分类、详情和清空数据行为通过。
- 运行相关 TypeScript 类型检查。
- 对比仓库和 `~/.codex/skills/codecomment` 的两个文件。
- 确认本机 `mentions_v2` 仍启用，并在 Codex 新任务中检查 `@codeComment` 是否出现在 Mention 列表。
- 页面只依赖后端通用 DTO；人工打开 `/skills` 检查新增条目、筛选、预览和详情，不新增或伪造运行入口。

## 风险与边界

- `@codeComment` 是当前 Codex 桌面端 Mention 行为，CLI 和 IDE 的标准 Skill 选择使用内部名称 `$codecomment`；两者都写入元数据，避免入口描述不一致。
- 仓库源文件和本机实体副本存在同步成本，因此每次安装后必须进行文件对比。
- 后端展示数据不是对 `SKILL.md` 的自动解析结果，更新真实 skill 时必须同步检查 seed 摘要。
- 当前工作区已有其他未提交改动，实现时只修改上述目标文件，不覆盖或提交用户的无关改动。
