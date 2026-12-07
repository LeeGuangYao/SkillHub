# GY Project Review Skill 正式设计文档

## 1. 背景

`gy-project-review` 是 Skill Hub 的第一个核心 skill。它的目标是辅助 Codex 做代码 Review：先理解项目背景，再重点审查未提交代码，识别交互链路和影响范围，最后输出风险、建议和验证点。

当前项目已有约束：

- Skill Hub MVP 只做技能列表、搜索、分类筛选、只读预览和详情页。
- Skill Hub MVP 不执行真实审查，不导出 `SKILL.md`，不安装 skill，不接 GitHub 或 MCP。
- `gy-project-review` 已在 `docs/03-gy-project-review-skill-spec.md` 中作为 seed 示例内容出现。

本设计在不突破 Skill Hub MVP 边界的前提下，优先产出一个真实可安装、可运行、可在本机 Codex 中方便触发的 skill；Skill Hub 中的内容是同源展示层。

## 2. 设计目标

### 2.1 产品目标

- 在 Skill Hub 中展示 `gy-project-review` 的用途、适用场景、工作流程、输出结构和注意事项。
- 让用户在 Skill Hub 中能理解这个 skill 解决什么问题、什么时候用、会产出什么。
- 在辅助说明中明确标注：该 skill 的重点是审查当前项目的未提交代码。
- 保持 Skill Hub 第一版只读展示，不出现运行、编辑、导出、安装等暂未实现能力入口。

### 2.2 真实 skill 目标

- 提供一个真实可安装、可运行的 `gy-project-review` Codex skill。
- 该真实 skill 是第一优先产物，Skill Hub seed 内容用于展示和管理说明。
- 让 Codex 在用户显式使用 `$gy-project-review` 或 `@gy-project-review` 时触发该 skill。
- 约束 Codex 默认重点检查未提交代码和暂存代码，不主动修改代码。
- 优化本地使用体验，让用户能通过个人专用入口 `$gy-project-review` 或 `@gy-project-review` 快速触发。
- 输出结构稳定，优先列出风险、建议和验证点。

## 3. 非目标

第一版不做：

- Skill Hub 页面内运行审查。
- Skill Hub 页面内生成或导出 `SKILL.md`。
- Skill Hub 页面内安装 skill。
- GitHub PR Review 集成。
- MCP 工具集成。
- 自动修复代码。
- 自动跑全量测试。
- 记录审查历史、风险分数或 findings。

真实 skill 第一版也不做：

- 自动修改文件。
- 自动提交代码。
- 自动创建 PR。
- 强制跑全量 build/test。
- 替代人工判断。

## 4. 总体方案

采用“两层同源”设计：

1. **SkillHub 示例层**
   - `gy-project-review` 作为后端 seed 数据。
   - 用于页面展示、搜索、分类筛选、预览和详情阅读。
   - 内容偏产品说明，面向用户理解。

2. **真实 Codex skill 层**
   - 创建真实的 `skills/gy-project-review/SKILL.md`。
   - 通过本地 `~/.agents/skills/gy-project-review` 符号链接供 Codex 发现。
   - 只面向本机 Codex 使用，第一版不设计云端部署或远程安装。
   - 内容偏执行指令，面向 Codex 使用。

两层共享同一套核心语义：

- 读取项目背景。
- 重点审查当前项目的未提交代码和暂存代码。
- 识别交互链路。
- 总结影响范围。
- 检查原逻辑影响、空引用、运行时报错、兼容性问题。
- 输出风险、建议和验证点。

## 5. SkillHub 示例层设计

### 5.1 基本信息

```text
name: GY Project Review
slug: gy-project-review
category: 审查
status: 草稿
version: 0.1.0
source: seed
```

### 5.2 简介

```text
辅助 Codex 按固定链路重点审查当前项目的未提交代码，聚焦项目背景、交互链路、影响范围、原逻辑回归、空引用、运行时报错、兼容性问题、建议和验证点。
```

### 5.3 适用场景

- 提交代码前做一次自查。
- 让 Codex Review 当前工作区的未提交代码和暂存代码。
- 检查新增代码是否影响原有逻辑。
- 检查交互、接口、状态和渲染链路是否有风险。
- 整理风险、建议和验证点，方便人工决策。

### 5.4 不适用场景

- 在 Skill Hub 页面内执行审查。
- 自动修复代码。
- 自动跑全量测试。
- 自动生成 PR Review。
- 替代人工确认产品逻辑或业务规则。

### 5.5 工作流程展示

1. 读取项目背景。
2. 重点审查未提交代码和暂存代码。
3. 识别交互链路。
4. 总结影响范围。
5. 检查对原逻辑的影响。
6. 检查空引用和运行时报错风险。
7. 检查兼容性问题。
8. 输出风险、建议和验证点。

### 5.6 输出结构展示

```text
1. 结论摘要
2. 高风险问题
3. 中低风险问题
4. 影响范围
5. 对原逻辑的影响
6. 兼容性风险
7. 建议
8. 验证点
9. 需要人工确认的问题
```

### 5.7 注意事项

- Skill Hub 中只展示该 skill 的说明，不执行真实审查。
- 辅助说明必须明确写出：审查重点是当前工作区的未提交代码。
- 页面不得出现“运行”“编辑”“导出”“安装”等按钮。
- 前端不得硬编码该 skill 内容，必须来自后端 seed 接口。
- 真实个人 skill 的 seed 映射必须带 `source: "manual"`，并可通过开发接口清空。

## 6. 真实 Codex Skill 设计

### 6.1 目录结构

第一版保持简单：

```text
skills/
  gy-project-review/
    SKILL.md
    agents/
      openai.yaml
```

暂不添加脚本。原因：

- 第一版核心是审查流程约束，不需要确定性脚本。
- Codex 已能直接使用 `git status` 和 `git diff` 获取上下文。
- 后续如果频繁重复收集审查上下文，再增加 `scripts/collect-review-context.sh`。

### 6.2 触发描述

`SKILL.md` frontmatter 建议：

```yaml
---
name: gy-project-review
description: Use when the user explicitly invokes $gy-project-review or @gy-project-review to review local uncommitted or staged code before commit or handoff, especially to inspect interaction paths, impact scope, regression risk, null-reference/runtime errors, compatibility issues, suggestions, and verification points.
---
```

### 6.3 执行原则

真实 skill 必须要求 Codex：

- 默认只审查，不修改文件。
- 用户明确要求修复后，才进入修改流程。
- 优先读取项目规则和背景文档。
- 重点检查未提交代码和暂存代码，这是该 skill 的核心边界。
- 如果用户指定文件、页面或模块，优先检查指定范围。
- 没有证据不下结论，区分事实、推论和猜测。
- Review 输出问题优先，按严重程度排序。

### 6.4 审查流程

1. **读取项目背景**
   - 读取 `AGENTS.md`。
   - 读取 README 或项目文档。
   - 读取 package、测试、构建配置中与改动有关的部分。
   - 如果项目规则指定必读文档，按规则读取。

2. **限定审查范围**
   - 查看 `git status`。
   - 查看 `git diff --stat`。
   - 查看 `git diff`。
   - 查看 `git diff --cached`。
   - 默认审查对象是未提交代码和暂存代码。
   - 不主动扩展到无关模块。

3. **识别交互链路**
   - 用户点击、输入、筛选、提交、跳转。
   - 状态更新、异步请求、缓存更新。
   - loading、empty、error 状态。
   - 弹窗、抽屉、表单和第三方组件副作用。

4. **总结影响范围**
   - 页面。
   - 组件。
   - 接口。
   - 数据结构。
   - 状态管理。
   - 样式和响应式布局。
   - 共享工具函数或公共组件。

5. **风险检查**
   - 原逻辑是否被破坏。
   - 新增判断是否改变旧行为。
   - 是否存在 `null` / `undefined` 访问。
   - 数组为空、字段缺失、接口返回异常时是否安全。
   - 异步竞态、重复请求、卸载后更新状态。
   - 路由参数、查询参数、接口参数兼容性。
   - 浏览器、Node.js、路径大小写、环境变量兼容性。
   - 样式溢出、遮挡、响应式断点问题。

6. **输出结果**
   - 先输出问题，再输出总结。
   - 每个问题要包含证据、影响和建议。
   - 不能声称测试通过，除非确实运行并看到结果。

### 6.5 输出格式

真实 skill 推荐固定输出：

```text
结论摘要

高风险问题
- [P0/P1] 标题
  证据：
  影响：
  建议：

中低风险问题
- [P2/P3] 标题
  证据：
  影响：
  建议：

影响范围

对原逻辑的影响

兼容性风险

建议

验证点

需要人工确认的问题
```

如果没有发现问题，应明确说明：

```text
未发现明确风险。剩余风险主要来自未运行的验证项：...
```

### 6.6 本地触发体验

真实 skill 必须优先服务本机 Codex 使用。推荐触发方式：

```text
$gy-project-review 检查当前项目未提交代码
@gy-project-review 检查当前项目未提交代码
```

设计要求：

- `SKILL.md` 的 description 只覆盖显式 `$gy-project-review` 或 `@gy-project-review` 入口。
- `agents/openai.yaml` 的 `default_prompt` 使用 `$gy-project-review 检查当前项目未提交代码`。
- `agents/openai.yaml` 设置 `allow_implicit_invocation: false`，避免和通用 review 类 skill 混淆。
- skill 被触发后，第一步必须说明本次审查重点是未提交代码。

## 7. 本地发现设计

### 7.1 本地发现入口

创建指向仓库源目录的符号链接：

```text
~/.agents/skills/gy-project-review
```

或在 `CODEX_HOME` 存在时放到：

```text
$CODEX_HOME/skills/gy-project-review
```

链接建立后，Codex 可通过 skill 发现机制触发。

### 7.2 本地源码与可用目录

第一版采用本地双目录：

```text
skills/gy-project-review
~/.agents/skills/gy-project-review
```

- `skills/gy-project-review` 是当前仓库内的源码目录，方便版本管理和后续在 Skill Hub 中展示。
- `~/.agents/skills/gy-project-review` 是 Codex 实际发现和使用的符号链接入口。
- 实现时先创建仓库源码目录，再建立指向该目录的符号链接。
- 验收标准以本机 Codex 能方便触发和使用为准。

### 7.3 SkillHub 与真实 skill 的关系

第一版 SkillHub 不负责安装真实 skill。它只展示说明。

后续如果要扩展，可以按这个顺序：

1. SkillHub 增加真实 skill 文件生成能力。
2. SkillHub 增加导出 `SKILL.md` 能力。
3. SkillHub 增加本地安装指引。
4. SkillHub 增加本地同步能力。

### 7.4 不做云端部署

第一版只服务用户本机 Codex：

- 不托管到云端。
- 不设计远程安装。
- 不接 GitHub skill 安装流程。
- 不做多人共享。

## 8. 数据同步策略

第一版不做自动同步，采用人工维护同源：

- SkillHub seed 内容保存中文展示版。
- 真实 `SKILL.md` 保存 Codex 执行版。
- 两者共享流程、输出结构和注意事项。
- 更新真实 skill 时，同步检查 seed 示例内容是否需要更新。

后续如果要减少重复，可以新增一个中间源文件，例如：

```text
skills/gy-project-review/source.json
```

再由脚本生成：

- SkillHub seed 数据。
- `skills/gy-project-review/SKILL.md`。

第一版不需要做这一步。

## 9. 影响范围

落地本设计预计影响：

- `docs/03-gy-project-review-skill-spec.md`
  - 更新 SkillHub 示例内容，使其与本设计一致。

- 后端 seed 数据文件
  - 更新 `gy-project-review` seed 的简介、流程、输出结构和注意事项。

- 新增真实 skill 目录
  - 新增 `skills/gy-project-review/SKILL.md`。
  - 新增 `skills/gy-project-review/agents/openai.yaml`。
  - 在本机 Codex 可发现的 `~/.agents/skills/gy-project-review` 创建符号链接。

不影响：

- Skill Hub 页面范围。
- 当前 API 边界。
- 当前前端路由边界。
- 当前 MVP 禁止事项。

## 10. 验证方案

### 10.1 SkillHub 示例层验证

- 打开 `/skills` 能看到 `GY Project Review`。
- 搜索 `审查` 或 `gy-project-review` 能过滤到该 skill。
- 分类选择 `审查` 能看到该 skill。
- 点击列表行后，右侧预览显示流程和输出结构。
- 进入详情页后，展示完整 section。
- 清空 seed 后，页面显示空状态。

### 10.2 真实 skill 验证

- `skills/gy-project-review/SKILL.md` frontmatter 合法。
- skill 名称使用小写和连字符。
- 链接到本地用户级 skills 目录后，Codex 能识别。
- 使用 `@gy-project-review 检查当前项目未提交代码` 或等价口令能方便触发。
- 对一个带未提交改动的项目发起 Review 请求时，输出包含：
  - 结论摘要。
  - 风险问题。
  - 影响范围。
  - 原逻辑影响。
  - 兼容性风险。
  - 建议。
  - 验证点。
- 未明确要求修复时，不修改文件。

## 11. 后续实现顺序

1. 新增真实 `skills/gy-project-review` skill 目录。
2. 本地运行 skill 校验脚本。
3. 建立 `~/.agents/skills/gy-project-review` 符号链接。
4. 用 `@gy-project-review 检查当前项目未提交代码` 或等价口令试用真实 skill。
5. 更新 `docs/03-gy-project-review-skill-spec.md`。
6. 更新后端 seed 数据中的 `gy-project-review` 内容。
7. 最小验证 SkillHub 页面展示。

## 12. 设计决策

1. **真实 skill 源码位置**
   - 默认放在当前仓库内：`skills/gy-project-review`。
   - 本地使用时把 `~/.agents/skills/gy-project-review` 链接到仓库源目录。
   - 这样仓库负责版本管理，用户级链接负责 Codex 发现和使用。
   - 第一版验收以本机 Codex 可方便使用为准。

2. **第一版是否加入辅助脚本**
   - 第一版不加入脚本。
   - 先用 `SKILL.md` 约束 Review 流程。
   - 等真实使用中发现重复收集 diff 成本较高，再增加 `scripts/collect-review-context.sh`。

3. **真实 skill 输出语言**
   - 默认中文输出。
   - 代码标识、命令、文件路径、异常名和 API 名保留英文。

4. **SkillHub 与真实 skill 的同步方式**
   - 第一版人工同步。
   - 实现时先更新真实 skill，再同步更新 SkillHub seed 示例内容。
   - 后续只有在重复维护成本明显出现时，再引入中间源文件和生成脚本。

5. **触发入口**
   - 优先支持 `$gy-project-review 检查当前项目未提交代码` 作为用户口令。
   - 兼容 `@gy-project-review 检查当前项目未提交代码`。
   - 不再使用 `检查未提交改动`、`做项目审查` 等泛化自然语言触发。
   - 不依赖云端或远程服务。
