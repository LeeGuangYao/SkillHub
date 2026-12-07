# GY Git 调用延迟优化实施计划

> **执行方式：** 实施时使用 `superpowers:executing-plans` 按任务顺序执行；只有明确需要独立并行任务时才使用 `superpowers:subagent-driven-development`。用户已确认执行，按下列任务实施并回填验证。

**Goal：** 消除普通 GY Git 调用中的可预见权限失败、1 秒短等待和无关启动流程，让已约 10 秒完成的脚本尽快返回给用户，并准确区分任务总耗时与脚本耗时。

**Architecture：** 保留 2.1.0 的确定性执行器、安全检查和合并顺序，主要修改 Codex 调用指令及项目协作规则。SkillHub 后端同步新版说明，前端通过已有 sections 数据展示；不新增 Git 执行 API。权限仍由宿主平台审批，skill 不改变权限或模型设置。

**Tech Stack：** Markdown / YAML 技能指令、Python 3 / Git 执行器、NestJS / TypeScript 后端、Next.js / React 前端、定向 unittest / Vitest 与工具调用记录核验。

**Spec：** [现行 GY Git 规格](../../03-gy-git-skill-spec.md)与[上一轮单次执行计划](2026-09-15-gy-git-single-run.md)作为基线；本计划第 1—5 节定义本次新增要求。预计发布为 **2.1.1**，保留公开命令与 CLI 参数。

**授权状态：** 2026-09-15 用户明确回复“确认执行”，允许实施本计划；已先记录确认，再修改技能、项目规则及前后端。2.1.0 是现有基线，2.1.1 完成后按真实验证结果回填。

## 1. 证据与问题定位

### 1.1 对应真实任务

- 任务名称：推送并合并到 develop。
- 任务 ID：`01a0a442-30d4-7491-a31b-cc9c17f11bfa`。
- 执行时间：2026-09-15 16:50:05—16:51:18，中国标准时间。
- 截图显示约 1 分 10 秒，任务接口记录 **73.217 秒**。
- 普通模式，没有进行代码审查；实际读取的 skill 版本为 2.1.0。
- 实际模型为 `gpt-6-astra`，推理档位为 `high`。
- 首次失败：`git add -A` 无法创建 `.git/index.lock`，尚未提交或推送。
- 成功重试：源提交 `357e3c2`，develop 合并提交 `88a97d9`，完成推送并恢复源分支。
- 原始记录：`/Users/liguangyao/.codex/sessions/2026/09/15/rollout-2026-09-15T16-49-56-01a0a442-30d4-7491-a31b-cc9c17f11bfa.jsonl`。实施者只提取工具参数、时间戳、结果状态和耗时元数据，不复制隐藏推理、无关上下文或敏感输出。

### 1.2 耗时口径

| 项目 | 数据 | 证据性质 |
|---|---:|---|
| 成功脚本内部总耗时 | 9.822 秒 | JSON `timings_ms.total = 9822.133` |
| 成功命令进程耗时 | 9.928 秒 | 任务命令记录，含脚本启动等开销 |
| 首次失败命令进程耗时 | 2.606 秒 | 任务命令记录 |
| 提权调用总等待 | 24.132 秒 | 调用发起至首次工具返回 |
| 其中首次返回前的进程等待 | 约 1.001 秒 | exec 返回字段 |
| 提权相关非进程等待估算 | 约 23.1 秒 | 两项之差，包含审批与宿主调度，无法进一步归因 |
| 其他启动、交互和收尾残余时间 | 约 37.6 秒 | 总时长扣除两次命令进程时间及上述估算；不是纯模型思考时间 |

注意：模型处理可与后台命令重叠，不能把所有工具间隔直接加到脚本耗时上。没有事件证据时不把 23.1 秒全部称为用户点击等待，也不把残余时间全部称为高推理耗时。

### 1.3 已确认原因

1. 默认 workspace-write 环境保护 `.git` 为只读，但首次命令未按已知权限环境申请提升，造成一次失败和后续处理。
2. 两次 `exec_command` 都使用 `yield_time_ms: 1000`，各增加了一次获取结果的 `write_stdin` 调用。
3. 已加载 GY Git 后，又读取 `using-superpowers`、项目 AGENTS 和业务世界观；正常单次 Git 请求仍有额外流程识别。
4. 整个任务产生 6 轮模型响应。2.1.0 约束了 helper 的 `run` 次数，却未明确工具权限、等待参数和项目启动例外。
5. 2.1.0 的性能修复有效：本次完整成功脚本已约 10 秒；当前首要工作是调用层，不是再次重写 Git 执行器。

## 2. 目标、验收指标与范围

### 2.1 必须满足的结构指标

| 编号 | 指标 | 验收方法 |
|---|---|---|
| A1 | 已知 `.git` 受保护时，首次真实写操作即走平台所需权限流程 | 核对第一条 run 的工具参数；不得先制造 index.lock 权限失败 |
| A2 | 普通成功路径只启动一次 helper run | 按进程启动记录计数，等待同一会话不算再次启动 |
| A3 | 首次进程等待为 30,000 ms | 核对工具参数；不是给 Python 增加不存在的 CLI 参数 |
| A4 | 命令在等待窗口内结束时，不再调用 write_stdin | 正常快任务的调用日志没有无用轮询 |
| A5 | 超过窗口时只等待已有 session/cell | 不重复 run，不为查询状态额外执行 Git 命令 |
| A6 | 普通模式只做必要的指令读取与参数解析 | 不读取业务世界观、无关流程 skill、完整 diff；上级强制要求除外并单独记录 |
| A7 | review 路径仍使用 preview --review / execute --review | 不因速度要求降级为普通 run |
| A8 | source push → fetch target → ff-only 更新 → merge → target push → restore 顺序保留 | 使用现有本地 bare 仓库回归验证目标最新提交被包含 |
| A9 | 成功收尾包含脚本耗时，明确不含审批与模型处理 | 从 JSON 读取，不估造任务总耗时 |
| A10 | 真实 Codex 入口、API 与页面均指向 2.1.1 的同一行为说明 | 链接检查、API 定向测试和浏览器核验 |

理想路径为：一次必要文件读取 → 一次 helper 执行 → 一次结果收尾。若内容已经在当前上下文完整加载，省去重复读取。正常任务目标不超过 3 轮模型响应；系统额外流程与超过 30 秒的长任务另行记录。

### 2.2 性能观察目标

- 保持完整脚本接近已有约 10 秒的表现，不减少安全检查来换速度。
- 无新增审批排队、网络和 hooks 稳定时，争取任务总耗时落在 **15—30 秒**；这是需要实测的观察目标，不是每次必达的承诺。
- 有审批等待时，分别报告 `任务总时间`、`脚本时间` 和能直接证明的 `审批/调度等待`。剩余值只称为残余开销。
- 不能因为平台仍用了 20 多秒审批，就修改数据或宣称优化失败在 Git 脚本；也不能只拿 10 秒脚本数据宣称整个任务达标。
- 保持同一模型和推理档位验证本次调用优化；低推理档位的对比另列，避免混淆改进来源。

### 2.3 全局约束

- 本计划实施须获得用户明确确认；2026-09-15 已确认，当前按确认范围实施。
- 保留所有已有未提交/未跟踪改动；不使用 reset、clean、stash 或覆盖式恢复。
- 不自动 commit/push 本次实现，不为性能测量重复向真实业务远端推送。
- 不运行项目级全量构建或测试；只执行本计划列出的定向验证。
- 不关闭 sandbox、自动审批审查、安全扫描、hooks 或 code review 要求。
- 不改全局 `~/.codex/config.toml`、插件缓存、永久权限规则或用户其他任务的模型。
- 公开命令保持 `$gy-git commit`、`$gy-git push`、`$gy-git push merge <target>`，显式 `codereview` 保留。
- 唯一维护源为 `/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-git`；`~/.agents/skills/gy-git` 继续使用现有符号链接。
- SkillHub 只提供说明，不增加执行、授权、模型切换或任务计时 API/按钮。

## 3. 具体方案

### 3.1 权限选择：提前判断，保留审批

根据宿主已经提供的权限上下文决定调用方式，不增加试写文件来探测权限。

| 已知环境 | 首次 run 的处理 |
|---|---|
| `.git` 被保护为只读，或所需网络被禁用，且平台提供提升权限入口 | 首次调用使用 `sandbox_permissions: "require_escalated"`，交由平台审批 |
| 已明确具备目标 `.git` 写入权限及所需网络权限 | 使用默认执行权限 |
| 权限信息不完整 | 依据平台已声明策略保守处理；不能虚构已获权限 |
| 平台禁止提升或审批拒绝 | 报告具体阻塞；不切换其他工具绕过拒绝 |

- commit 只请求所需 Git 元数据写权限；push / push-merge 还涉及远端网络访问。
- 指令层的用户授权与平台实际权限分开处理，用户说“执行”不能当作沙箱已经开放。
- 不固定对所有宿主无条件提升权限，不添加永久 allow 规则。
- 若实际环境与声明不同，只有结果能够证明尚未产生提交/远端副作用，才按平台要求做一次受控重试。已有 partial 结果时先保留并说明已完成状态，不能盲目重跑整个流程。

### 3.2 等待方式：一次等待命令完成

在本机已知 workspace-write 且 `.git` 受保护的场景，Codex 工具调用应采用下列形态。这里的代码是调用规范，不是本计划当前要执行的命令。

```javascript
// @exec: {"yield_time_ms": 60000, "max_output_tokens": 6000}
text(await tools.exec_command({
  cmd: "python3 -B '/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-git/scripts/gy_git.py' run --mode push-merge --repo '/Users/liguangyao/Desktop/homsom/Homsom.PC.Monorepo.Client' --target develop",
  sandbox_permissions: "require_escalated",
  justification: "按用户请求提交并推送当前分支，获取最新 develop 后合并、推送并切回；需要 Git 元数据写入及远端网络访问。",
  yield_time_ms: 30000,
  max_output_tokens: 6000
}));
```

- 内层 30 秒是“最长等待窗口”，命令 10 秒完成就立即返回，不会固定睡满 30 秒。
- 外层编排窗口设置 60 秒，用于容纳必要审批加内层等待；工具不支持该参数时使用其支持的上限，不虚构能力。
- 单次等待不得超过 60 秒。仍运行时按当前工具协议继续等待，并保持必要进展说明。
- `exec_command` 返回 `session_id` 时用 `write_stdin` 等待该 session，首选 `yield_time_ms: 30000`。
- `functions.exec` 返回 `Script running with cell ID` 时用 `functions.wait` 等待该 cell；不要混用 cell ID 与 session ID。
- 成功返回后直接报告 JSON，不再补 status/log/远端查询。验证工作由 helper 的已有流程负责。
- 提升权限所需时间不由 `yield_time_ms` 消除，这个参数只减少不必要的模型往返。

### 3.3 普通模式启动范围

仅当用户明确请求 GY Git 的 commit、push、push merge，且没有编码、审查或需求分析要求时适用：

1. 读取需要生效的 AGENTS 指令及 GY Git 主入口；同一轮可并行读取独立文件。
2. 若内容已完整存在于当前任务上下文，不重复读取。
3. 不因为普通 Git 操作触发 using-superpowers 的额外流程识别、brainstorming、TDD、独立 review 或业务架构加载。
4. 不读取 gy-git references 或 helper 源码来“研究如何执行”；普通所需参数必须写在主入口中。
5. 上级系统/开发者指令仍然生效。项目范围外的 AGENTS 没有相应例外时，不能靠 skill 文本静默覆盖；应记录实际必要读取带来的开销。
6. 有编码、spec、review、冲突修复等附加要求时，回到对应项目流程；不能套用纯 Git 例外。

在两个目标仓库的 AGENTS 中明确这个范围，而不是修改安装的 Superpowers 插件缓存。

### 3.4 模型与推理档位

- 主方案首先保持用户当前模型和档位，用于证明权限/等待/启动路径的独立收益。
- 文档可建议：普通 Git 使用较低推理档位；code review 使用用户选择的适当档位。
- `SKILL.md`、`agents/openai.yaml` 不能被当作自动切换当前模型/推理档位的可靠机制；不添加未经支持的配置键。
- 如用户随后明确要求设置普通 Git 专用低推理环境，再通过产品已支持的入口处理。本计划不自动修改全局设置或强行切换正在运行的任务。
- “不进行代码审查”不等于模型完全不处理输入；不承诺零思考、零网络延迟或固定秒数。

### 3.5 结果输出与 SkillHub 展示

普通成功收尾示例：

```text
已推送并合并到 develop，已切回原分支，工作区干净。
源提交：357e3c2；目标提交：88a97d9。
脚本耗时 9.82 秒（不含审批和模型处理）。
```

- SHA 和耗时必须取自本次 JSON，不使用示例数值代入真实结果。
- partial/blocked 继续说明实际完成步骤、失败原因和恢复状态；不强行套用成功模板。
- SkillHub 新增后端 section“执行与耗时”，同时在预览和详情展示。
- 面向用户的文案说明“一次执行、按需审批、总耗时的组成”，不展示伪造的实时计时或“保证 15 秒”标签。
- 工具的 `sandbox_permissions`、`yield_time_ms` 等参数写入技能内部指令和执行参考；页面公开命令仍清晰可读，避免把 JavaScript 参数混进可复制的 shell 命令。

## 4. 文件清单与职责

以 `/Users/liguangyao/Desktop/ai/SkillHub` 为维护仓库根目录：

| 文件 | 计划变更 |
|---|---|
| `skills/gy-git/SKILL.md` | 2.1.1；普通模式权限选择、30 秒等待、长任务续等、精简启动和真实耗时收尾 |
| `skills/gy-git/agents/openai.yaml` | 默认提示明确遵循主入口的权限/等待策略，不预填执行操作，不加入模型自动切换字段 |
| `skills/gy-git/references/execution.md` | 补齐工具调用参数、两层等待、审批/partial 边界与耗时口径 |
| `skills/gy-git/references/review.md` | 核对并补充 review 执行阶段可复用等待策略，保留补审条件 |
| `skills/gy-git/scripts/gy_git.py` | 只读核对；本计划不改变已有 Git、安全和恢复逻辑 |
| `skills/gy-git/scripts/gy_git_test.py` | 复用现有 CLI/契约测试；不为文案机械增加镜像测试 |
| `AGENTS.md` | 添加普通 GY Git 窄范围启动例外，保留非 Git 实现任务的必读文档要求 |
| `docs/02-tech-stack-and-architecture.md` | 同步普通 Git 调用与业务实现流程的长期边界，避免规则冲突 |
| `apps/api/src/seed/seed-data.ts` | 只更新 GY Git 记录，版本、更新内容、notes 与“执行与耗时”section |
| `apps/api/test/skills.service.spec.ts` | 验证 2.1.1 与维护源一致、新说明和原公开用法保留 |
| `apps/web/features/skills/components/skill-highlights.tsx` | 通用 highlight 规则识别“执行与耗时”，不写死 gy-git slug |
| `apps/web/features/skills/__tests__/skill-shell.test.tsx` | 验证新版说明来自后端、预览与详情均显示一次 |
| `docs/03-gy-git-skill-spec.md` | 更新现行调用契约与版本 |
| `docs/seed-data.md` | 同步目录映射及新增说明区块 |
| `docs/07-gpt-6-astra-skill-update.md` | 顶部追加 2.1.1 后续说明，保留旧版历史测试记录 |
| 本计划文件 | 实施时回填完成项、验证数据、限制与交付状态 |

Homsom 仓库的两个规则文件也在本次计划范围内：

- `/Users/liguangyao/Desktop/homsom/Homsom.PC.Monorepo.Client/AGENTS.md`：普通 GY Git 的启动例外。
- `/Users/liguangyao/Desktop/homsom/Homsom.PC.Monorepo.Client/.agents/architecture/project.md`：同步长期规则，业务实现/审查仍执行原启动协议。

前端现有 `skill-preview.tsx`、`skill-detail.tsx` 已使用统一 highlights 组件，预计不需要重复修改；CSS 保留上一轮 `min-width: 0` 与代码块内部滚动处理。未经新证据不扩大文件范围。

## 5. 实施任务

### 任务 1：建立变更基线与调用契约

**文件：** 本计划、第 4 节全部候选修改文件。

**输入：** 真实 73.2 秒任务记录、当前 2.1.0 文件和用户确认。

**输出：** 本次精确修改清单、原始 SHA256 基线、普通模式调用契约。

- [x] 记录用户对本计划的执行确认，先写回本计划。
- [x] 读取 SkillHub 规定的 `CODEX_EXECUTION_PLAN.md`、docs 00/01/02/04；这是修改技能/前后端的实施任务，不能使用纯 Git 例外。
- [x] 获取两仓库当前状态；记录候选文件 SHA256，保留现有未跟踪 skill 和用户未提交改动。
- [x] 用完整工作文件副本实施；不直接从 HEAD 创建一个丢失现有未提交内容的环境。临时副本放在 `/private/tmp`。
- [x] 将第 3 节权限表和工具样例整理进主入口；所有路径参数按实际用户仓库解析、独立正确转义。
- [x] 将“普通 run 不支持 review 标记、review 必须显式绑定快照”的原契约列为不可回归项。

**完成标准：** 清单与 SHA 基线已保存；实施者能明确每个待改文件的职责，不需要重新研究业务代码。

### 任务 2：更新技能入口与项目启动例外

**文件：** GY Git 主入口、openai.yaml、两个 references；两个仓库的 AGENTS 与相应长期架构文档。

**输入：** 任务 1 的调用契约与精确变更基线。

**输出：** 真实 Codex 可读取的 2.1.1 调用规则；普通 Git 的启动例外。

- [x] 在 SKILL.md 主入口写入第 3.1—3.3 节的完整策略，避免普通调用为找参数再读 references。
- [x] 用以下文案方向更新 default_prompt，保持不带参数只显示帮助：

```yaml
interface:
  display_name: "GY Git"
  short_description: "commit 仅提交｜push 提交并推送｜push merge <分支> 合并｜codereview 审查"
  default_prompt: "使用 $gy-git；无操作仅显示帮助。明确操作后按主入口选择所需权限并执行一次 run，等待窗口为 30 秒；追加 codereview 才进入预览与审查。"
policy:
  allow_implicit_invocation: false
```

- [x] 在项目 AGENTS 的启动协议附近加入以下限定语，并在对应长期文档同步：

```text
普通 GY Git 例外：用户仅请求 $gy-git commit、push 或 push merge，且未要求
编码、审查、需求分析或冲突修复时，只读取适用 AGENTS 和 gy-git 主入口。
已完整加载的内容不重复读取；不额外加载业务世界观或流程技能。
按 gy-git 执行参数完成操作并报告结果。平台权限、Git 安全检查与上级指令
仍然生效。包含 codereview 或业务修改的任务不适用此例外。
```

- [x] 在 review reference 中只补“执行阶段使用相同的权限与等待策略”；保留 preview --review、execute --review、snapshot 和目标变化补审。
- [x] 成功输出模板增加脚本耗时；失败模板继续保留 partial 的真实已完成状态。
- [x] 核对所有示例没有把 `yield_time_ms` 或 `sandbox_permissions` 传给 Python CLI，没有写成固定 sleep 30 秒。

**验证：** 执行任务 5 的普通/长任务/review 行为演练；纯文案和规则不另外建立逐字匹配的测试体系。

### 任务 3：同步 SkillHub API 和前端展示

**文件：** seed-data.ts、skills.service.spec.ts、skill-highlights.tsx、skill-shell.test.tsx。

**输入：** 2.1.1 技能规则；现有 `SkillSectionDto`（id、title、content、sortOrder）。

**输出：** 后端返回“执行与耗时”section；预览和详情通过同一组件展示该内容。

- [x] 先在 API 测试中增加以下行为断言，确认当前 2.1.0 不满足新版要求：

```typescript
const detail = service.findOne("gy-git");
const execution = detail.sections.find((section) => section.title === "执行与耗时");
expect(detail.version).toBe("2.1.1");
expect(execution?.content).toContain("按需审批");
expect(execution?.content).toContain("脚本耗时");
expect(execution?.content).toContain("任务总耗时");
expect(detail.notes.some((note) => note.includes("skill 本身不切换模型"))).toBe(true);
```

- [x] 在现有前端 GY Git fixture 中，用以下独特内容覆盖新增 section，证明页面数据来自 API：

```typescript
section.title === "执行与耗时"
  ? { ...section, content: "后端返回的执行说明：按需审批，脚本耗时与任务总耗时分别理解。" }
  : section
```

- [x] 新增两条前端用例：选中 GY Git 后预览能看到上述内容；进入详情后“执行与耗时”标题和上述内容各只出现一次。使用现有 `SkillShell`、`SkillDetail`、`mockFetch`，不新增网络依赖。
- [x] 运行这两个测试文件中的新增/受影响用例，确认新版行为尚未实现时失败。
- [x] 更新后端 GY Git 的 version、summary、notes、“本次更新”和 workflow 描述；新增 section：

```typescript
{
  id: "gy-git-section-execution-time",
  sortOrder: 4,
  title: "执行与耗时",
  content: "普通操作一次执行，按需审批。脚本耗时表示 Git 流程的执行时间；任务总耗时还包含模型处理、工具调度和权限审批。长任务继续等待同一次执行，不重复提交或推送。"
}
```

将后续 section 的 sortOrder 顺延，保持唯一且稳定；公开调用指令不变。

- [x] 在 `isSkillHighlight` 中增加 `section.title === "执行与耗时"`；使用既有普通文本分支，继续仅把“调用指令”渲染为 code block。
- [x] 运行定向验证：

```bash
pnpm --filter api exec vitest run --no-cache test/skills.service.spec.ts
pnpm --filter web exec vitest run --no-cache features/skills/__tests__/skill-shell.test.tsx
```

**完成标准：** 两个测试文件通过；前端没有 gy-git 业务数据硬编码，也没有增加任何执行或权限按钮。

### 任务 4：同步规范与真实安装入口

**文件：** docs/03、docs/seed-data、docs/07、现有 skill 符号链接。

**输入：** 任务 2 的技能规则与任务 3 的目录展示。

**输出：** 网站与 Codex 使用一致的 2.1.1 说明。

- [x] docs/03 写入权限选择、等待窗口、普通启动边界、性能口径及低推理设置限制。
- [x] docs/seed-data 记录“执行与耗时”来自真实 skill 的手工目录映射。
- [x] docs/07 顶部标注后续 2.1.1 更新；历史 2.0.0/2.1.0 测试和性能记录保持原日期与原口径。
- [x] 核对实际 `~/.agents/skills/gy-git` 仍指向唯一维护源；不创建 `~/.codex/skills/gy-git` 实体副本。
- [x] 运行已存在的 CLI 契约校验，不重复全套 helper 回归：

```bash
GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null PYTHONDONTWRITEBYTECODE=1 python3 -B skills/gy-git/scripts/gy_git_test.py GyGitSkillContractTests
```

**完成标准：** metadata、API 版本和说明一致；run/preview/execute help 与文档匹配。

### 任务 5：真实行为演练与定向 Git 回归

**文件：** 现有 gy_git_test.py；临时仓库及一次性验证记录，不添加产品运行记录功能。

**输入：** 最新 SKILL.md 与实际 Codex 工具能力；不预先替代理解测试场景的代理指定“正确答案”。

**输出：** 每个场景的实际工具参数、调用次数和可证明的结果。

- [x] 复用现有测试工具创建临时仓库和本地 bare remote，使用合成文件；不包含真实业务代码和凭据。
- [x] 用独立行为演练验证下表；普通模式演练只给公开请求和必要环境，不额外提醒应如何调用。

| 场景 | 必查结果 |
|---|---|
| 普通 push merge，声明 `.git` 受保护 | 第一次 run 走所需权限流程；无失败探测；初始等待 30 秒 |
| 已明确具备所需权限的普通 push | 使用默认权限；不无故申请提升 |
| 长任务超过 30 秒 | 只等待已有 session/cell；不再启动 helper |
| 宿主审批拒绝 | 报告拒绝与未完成部分；不换工具/脚本绕过 |
| 仅选择 GY Git，无操作 | 只显示帮助，不写 Git |
| push merge 缺 target | 只澄清目标，不默认 develop |
| push merge develop codereview | 保留审查路径与 snapshot；不能使用普通 run |
| 普通 Git 与业务代码修改混合请求 | 不使用纯 Git 启动例外 |

- [x] 对审批拒绝、长任务和权限可用分支，允许通过测试环境/工具结果夹具演练；不得为测试故意修改用户真实权限或全局配置。夹具验证只证明行为，不作为真实耗时数据。
- [x] 因 gy_git.py 运行逻辑不变，只运行以下现有关键回归，确认新入口没有要求非法参数或改变合并行为：

```bash
GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null PYTHONDONTWRITEBYTECODE=1 python3 -B skills/gy-git/scripts/gy_git_test.py \
  GyGitCliTests.test_run_commits_without_preview_or_message \
  GyGitCliTests.test_run_handles_remote_target_advance_internally \
  GyGitCliTests.test_review_flag_is_bound_to_snapshot \
  GyGitCliTests.test_review_push_merge_stops_on_stale_untracked_target \
  GyGitCliTests.test_execute_push_merge_aborts_conflict_and_restores_source
```

- [x] 核对正常演练远端 target 同时包含执行前新增加的远端 target 提交和 source 提交，最后恢复 source。
- [x] 对存在 actual timing 的演练分别记录：总时长、helper 总时长、run 启动次数、等待次数、审批/调度可见时长、模型及档位。只记录可证明的信息。

**完成标准：** 完成 A1—A9 的结构检查并注明证据层级；未变化的执行器不重跑耗时全套，也不进行新的业务代码审查。

**实际证据范围：** 普通成功路径、目标最新提交包含关系及恢复源分支已在临时本地 bare 仓库实跑；审批、拒绝、长任务等待及输入分流共 9 个场景完成了独立假设情景决策演练，未真实触发平台审批或超过 30 秒的工具等待。A1/A5 的真实宿主事件仍待正常使用日志印证。A6 通过的前提是调用首次上下文包含更新后的目标项目 AGENTS；旧上下文的第一次演练曾失败，保留原记录。

### 任务 6：写回、页面验收与效果观察

**文件：** 精确变更清单中的已修改文件、本计划。

**输入：** 所有定向检查通过的临时副本与任务 1 的原始 SHA 基线。

**输出：** 实际维护源中的 2.1.1、用户可查看的页面与完整验证记录。

- [x] 写回前逐文件核对原始 SHA；若源文件发生并发改动，先合并本次修改，不覆盖用户新内容。
- [x] 仅写回精确清单中的本次文件；对权限范围外的写入使用平台正常审批。
- [x] 再次核对真实 Codex 链接读取到 2.1.1；通过链接执行 `run --help`，不执行真实 push。
- [x] 确认 SkillHub API 已重载 seed。若重启必要，只管理本任务启动的开发服务，不停止用户其他服务。
- [x] 在 `/skills` 选中 GY Git、在 `/skills/gy-git` 查看详情；核对版本、新说明及公开指令，1024px 和 1280px 页面不横向撑宽。
- [x] 如果实现未修改布局且上述页面通过，不扩大到全项目构建、全量浏览器回归或全局重测。
- [x] 写回测试结果、实际修改文件、演练数据和仍未测得的指标；不要把旧版本测试数量当作新版本全套通过。
- [ ] 【后续效果观察】保存 2.1.1 发布后的首次用户正常调用作为真实效果样本。仅在用户主动授权该 Git 操作时采集，不为本计划验收擅自发布业务改动。

**完成标准：** 实际源与测试副本一致，A10 满足；新版本调用结构已经验证。没有新的真实业务调用样本时，明确“真实整体耗时待下一次正常使用观察”，不能声称已保证 15 秒。

## 6. 效果记录

| 指标 | 2.1.0 已知样本 | 2.1.1 独立演练 |
|---|---:|---|
| 样本性质 | 用户真实 GitLab 操作 | 合成文件、临时本地 bare remote；不可直接比较网络耗时 |
| 模型/档位 | gpt-6-astra / high | 继承当前任务设置，未做模型档位对照实验 |
| 任务总耗时 | 73.217 秒 | 未测得；待下一次用户正常调用 |
| 成功 helper 内部耗时 | 9.822 秒 | 5.554 秒；命令进程 5.975 秒 |
| helper 启动次数 | 2 | 1 |
| 首次等待窗口 | 1,000 ms | 30,000 ms，完成即返回 |
| write_stdin 次数 | 2 | 0 |
| 预见性权限失败 | 1 | 本地可写演练 0；受保护路径仅完成情景决策核验 |
| 可见权限/调度等待估算 | 约 23.1 秒 | 本地可写环境，无实际提权审批样本 |
| 正常路径调用结构 | 6 轮模型响应 | 必要文件读取 → 一次 run → 结果收尾；另有测试报告写入 |
| 目标最新提交包含关系 | 成功 | 成功，随后恢复 source，工作区干净 |

第二次演练只读取 AGENTS 和主 SKILL，无额外流程技能、业务世界观或补充 Git 查询。临时仓库验证脚本行为和调用结构；既不证明真实 GitLab 任务已达到 15—30 秒，也不能消除平台审批排队时间。

## 7. 风险、失败处理与回滚

- **平台审批仍慢：** 保留审批，准确展示等待来源；不切换无限权限模式。审批延迟不能通过 prompt 硬性消除。
- **上级规则仍要求加载流程：** skill 不能覆盖更高优先级规则；实施时检查实际调用日志，说明剩余强制步骤，不宣称已完全消除。
- **等待机制被误写成 sleep：** 必须使用工具等待窗口；用 30 秒内完成的场景证明能立即返回。
- **指令过长反而增加处理：** 普通入口只保留必要决策、参数与错误处理；深入说明放 reference，普通调用不加载。
- **模型档位改变影响其他任务：** 不自动修改全局档位；可选设置单独授权与比较。
- **项目规则例外过宽：** 限定纯 GY Git；代码实现、审查、spec 和冲突修复仍走原流程。
- **文档与展示不同步：** 同时发布技能版本、API seed、前端 section 和测试；版本对齐测试作为合入前检查。
- **回滚：** 只撤销本次新增的规则段、调用说明和前端 highlight 变更，保留用户其他改动及 2.1.0 的执行器性能/安全修复；不使用仓库级 reset。

## 8. 计划自检与交付边界

- [x] 已覆盖首次权限选择、30 秒等待、启动流程、SkillHub 前后端、实际 Codex 入口及低推理档位边界。
- [x] 已定义具体文件、任务输入/输出、示例内容、定向测试命令与真实行为验收。
- [x] 已区分观测事实、估算和未来目标；没有宣称 38 秒全是思考或 23 秒全是人工审批。
- [x] 已明确项目规则变更只针对普通 Git，不关闭平台权限或现有安全防护。
- [x] 已明确实施顺序、写回保护、失败处理与回滚范围。
- [x] 用户确认执行本计划。
- [x] 任务 1—6 的实施、写回及本次可执行验证已完成；首次真实业务调用的整体耗时单列为后续观察。

## 9. 官方配置依据

- `.git` 在默认 workspace-write 的可写根目录下仍属于受保护只读路径：[Protected paths in writable roots](https://learn.chatgpt.com/docs/agent-approvals-security#protected-paths-in-writable-roots)。
- `model_reasoning_effort` 与审批/沙箱策略属于 Codex 配置概念；本计划不自动更改它们：[Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference#configtoml)。

## 执行记录

- 2026-09-15：按用户要求编写详细计划；本轮未修改技能、项目规则、前后端代码或 Codex 配置，未执行真实 Git 发布。

- 2026-09-15：用户回复“确认执行”；已记录执行确认，开始本计划实施。

- 2026-09-15：已建立包含当前未提交文件的临时副本与 SHA256 基线；按计划修改技能、两个仓库规则、SkillHub 后端映射与前端通用展示。
- 2026-09-15：API 新增/受影响测试先出现 3 项预期失败，前端新增 2 项先失败；实现后 API 17 项、前端 13 项全部通过（--no-cache）。
- 2026-09-15：原 helper 契约及 5 项关键回归共 6 项通过，用时 36.065 秒；Git 执行器与其测试文件 SHA 均与 2.1.0 基线一致。Ruby YAML 验证版本、默认提示和显式调用策略通过。

- 2026-09-15：首次独立本地演练 run 1 次、等待窗口 30 秒、无轮询/重试，脚本 6.449 秒；仍额外读取 using-superpowers 和业务世界观，A6 未通过。已把窄启动例外移到两个 AGENTS 顶部，并在 skill description/default_prompt 提前说明普通 Git 路由；后续重验需让首次上下文包含实际新项目规则。此演练不是用户真实 GitLab 总耗时样本。

- 2026-09-15：第二次独立演练在首次上下文提供目标新 AGENTS 原始规则后通过 A6：只读 AGENTS 和 skill 主入口，一次 run，30 秒等待，零额外流程技能/世界观/轮询/Git 查询；脚本 5.554 秒，本地 bare 目标先更新后合并并恢复 source。报告写入是测试附加步骤，不计入正常 Git 调用结构；未测量任务总时长，不声称真实业务 GitLab 达到 15 秒。

- 2026-09-15：独立质量检查未发现需阻断交付的问题；A6 在首次上下文包含新版项目规则的前提下通过。9 个权限、等待与分流场景为假设情景决策测试，未把它们记录为真实审批或真实长任务测试。
- 2026-09-15：按 SHA256 基线保护写回精确 16 个文件；写回后全部目标文件与验证副本一致，基线内其他文件无变化。实际 `~/.agents/skills/gy-git` 链接入口读取到 2.1.1，YAML 校验及 `run --help` 通过；Git 执行器保持不变。
- 2026-09-15：实际 SkillHub API 与网页已重载；列表预览及详情均显示 2.1.1 和后端“执行与耗时”，公开命令保留。浏览器核验 1024px、1280px 页面均无横向溢出。
- 2026-09-15：完成实施与交付，保留为未提交改动。定向验证汇总：API 17/17、前端 13/13、Git 契约与关键回归 6/6，通过。未进行全项目构建/测试、真实业务 Git 发布或全局模型/权限配置修改。首次用户正常调用的任务总耗时尚待观察。
