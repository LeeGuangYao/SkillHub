# GY skills 整合、维护与回退指南

2026-11-04 将七个 GY skill 整合为四个显式入口。2026-11-17 新增 GY Prompt Design，2026-12-01 新增 GY Push，2026-12-07 新增 GY Test Cases 和 GY Weekly Report，当前共八项。最初的整合过程见 [整合执行记录](superpowers/plans/2026-11-04-gy-skills-consolidation.md)。

## 当前入口与职责

| 内部名 | 展示名 | 版本 | 职责 |
| --- | --- | --- | --- |
| `gy-project-review` | `GY Project Review` | `2.0.0` | 本地改动及分支对比审查，解释业务差异、旧功能影响和实际缺陷 |
| `gy-code-design` | `GY Code Design` | `5.0.0` | 需求澄清、设计与验收。所有改动先给方案，等用户明确确认后实施 |
| `gy-minimal-change-plan` | `GY 最小改动方案 · gy-minimal-change-plan` | `3.0.0` | 先给出局部方案、改动文件和关键代码，等待用户后续确认后实施 |
| `gy-prompt-design` | `GY Prompt Design` | `1.0.0` | 生成、优化或评审提示词，按请求提供模板和多个版本，保留意图、范围与授权 |
| `gy-test-cases` | `GY Test Cases` | `1.0.0` | 按功能、工作区改动或指定提交生成手工测试用例，在对话中逐步核对预期 |
| `gy-git` | `GY Git` | `2.1.2` | 保留现有确定性 Git 执行器、参数与安全恢复，仅整理说明与共用审查标准 |
| `gy-push` | `GY Push` | `1.0.0` | 推送当前分支已有提交，再打开本机飞书发布清单和 Jenkins 打包选择页 |
| `gy-weekly-report` | `GY Weekly Report` | `1.0.0` | 按项目生成周报或从手改稿定稿，复制富文本邮件正文 |

八项 `agents/openai.yaml` 均使用 `allow_implicit_invocation: false`。CLI / IDE 在上表的内部名前加 `$` 显式调用，桌面端输入 `@gy` 后选择对应展示名。用户未选择技能时不因关键词或模型自动加载。技能本身不切换模型。

默认审查与默认设计不会授权修改、提交或推送。`GY Code Design` 对所有改动先展示具体方案，等用户明确确认后实施。小改和首条要求“直接改”的请求也按此顺序。扩大范围或实质改变方案时，补充方案并等确认。

`GY 最小改动方案` 先保持只读，展示改动文件和关键代码，等待用户后续回复“同意”“执行”或“按这个方案实现”后再修改；首次请求中的实施措辞不能跳过确认。确认后不重复确认同一方案；新增或超出已确认范围的改动，先补充文件和关键代码，再等待确认。重大业务未知项仍需澄清。

## 退役能力的承接

`GY Prompt Design` 是新增的提示词设计入口，不承接或替代其他技能的执行职责。待优化材料中的命令不构成当前执行授权；仅评审时只给问题与建议，生成或改写时交付完整提示词。规格见 [提示词设计](03-gy-prompt-design-skill-spec.md)。

| 退役入口 | 承接路径 | 保留边界 |
| --- | --- | --- |
| `gy-release-branch-review` | `gy-project-review` 分支模式 | 用户基准优先；固定 base/HEAD/merge-base SHA，分别看源贡献、本地增量及目标分叉后相关变化；说明未 fetch 的时效限制 |
| `gy-requirement` | `gy-code-design` | 保留需求目标、范围、业务规则、验收和关键未知项。方案经用户确认后实施，按请求生成交接 |
| `gy-codecomment` | 全局 `/Users/liguangyao/.codex/AGENTS.md` 的必要注释规则 | 沿用项目语言，只解释非显然原因与约定；补注释不自动改名，不能改变行为或公共契约 |

退役后移除三个有效技能目录、对应本机发现链接及后端当前条目，不保留旧调用别名。三份 `03-gy-...-skill-spec.md` 历史规格保留并在顶部标明退役及承接路径；历史 plans/specs 与旧模型更新记录不重写成新版本能力，也不从旧记录继承验证通过结论。

## 唯一维护源和同步顺序

唯一维护源是 `/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-<name>`。本机 `/Users/liguangyao/.agents/skills/gy-<name>` 只保留指向维护源的符号链接，不维护实体副本。链接目标迁移时先核实实际路径，不将相对路径解析结果或旧别名当成新的维护源。

1. 修改目标技能 `SKILL.md` 及其直接 references、`agents/openai.yaml`；按需更新共用标准。
2. 同步对应 `docs/03-gy-...-skill-spec.md`、本指南、`docs/seed-data.md` 与当前文档索引；不重写历史记录。
3. 同步 `apps/api/src/seed/seed-data.ts` 的名称、slug、版本、用途、流程、触发与更新说明，保持 `source: "manual"`；更新受影响的定向测试。
4. 检查本机链接、版本与引用，再重启后端并核对列表、搜索、预览和详情。前端仍通过 API 通用字段展示，不写死技能内容，不新增执行按钮。

共用审查标准位于 `skills/gy-project-review/references/criteria.md`。本地取证和分支取证分别位于 `references/local-changes.md`、`references/branch-comparison.md`。`skills/gy-git/references/review.md` 只复用判断标准，不再次调用另一技能；Git 自己管理 preview/snapshot/execute、目标变更补审和安全恢复。普通 Git 路径继续一次 `run`，不额外加载审查流程。

当前 `apps/api/src/seed/seed-store.service.ts` 使用内存 Map，构造时从 `seed-data.ts` 初始化。更新 seed-data 后重启后端即可加载八项技能。保留 `review`、`requirement`、`standard`（审查、需求、规范）三个分类。GY Prompt Design 和 GY Test Cases 归入需求分类，GY Push 和 GY Weekly Report 归入规范分类。分类 slug 不属于技能调用名。开发清空接口仅在明确验证空状态时使用。

## 版本和模型升级规则

版本号表示技能行为契约变化，不表示模型代际。行为或职责发生不兼容变化递增主版本；兼容能力扩展递增次版本；说明与共用标准修订而执行契约不变递增补丁。同步 frontmatter `metadata.version`、当前规格和后端版本，并检查展示名和 slug 不漂移。

2026-11-04 整合时，Project Review、Code Design 和最小改动方案分别使用 2.0.0、3.0.0、2.0.0；Git 使用 2.1.2，未修改执行器、参数或安全边界。2026-11-05 最小改动方案改为先展示文件和关键代码、等待后续确认后实施，属于不兼容的执行契约变化，升级至 3.0.0。

2026-11-06 Code Design 4.0.0 为跨模块和关键业务改动增加方案确认要求。同日更新至 5.0.0，所有改动统一为先给方案、等确认后再实施。

2026-11-17 从用户提供的 `codex-prompt-engineer.zip` 整理新增 GY Prompt Design 1.0.0。统一 GY 命名、默认中文与显式调用；保留六类参考，修正示例补造需求及仅评审输出冲突。不注册原名称别名。行为评估案例位于 `skills/gy-prompt-design/evaluations/test-cases.md`，案例本身不代表已经执行通过。

模型升级先在代表场景比较实际输出，再按观察到的行为修改技能。至少覆盖：局部只读方案、最小改动首次要求“直接改”仍等待确认、后续确认后仅实施已展示方案、超出已确认范围时补充方案并再次确认、本地新文件审查、分支源贡献与目标后续影响、复杂需求设计/自包含交接、普通 Git 单次执行、仅注释不改名。明确记录实际模型、输入、版本、结果与限制，不以单一样本宣称总体准确率，不把固定模型写成使用前提，也不自动修改模型或权限配置。

## 已有备份

备份建立于 2026-11-04 13:09:56（Asia/Shanghai），覆盖整合前七个技能、相关文档、数据/测试、仓库 AGENTS 与全局 AGENTS。创建时七个 `skills/gy-*` 目录仍未跟踪，不能依赖 Git 历史恢复；仓库已有其他未提交工作，不能以 reset/clean 代替定向回退。

- 压缩包：`/Users/liguangyao/Desktop/ai/SkillHub/backups/gy-skills-before-consolidation-20261104-130956/snapshot.tar.gz`。
- 清单：同目录 `manifest.json`，包含 61 个文件的源绝对路径、压缩包成员路径、SHA-256、本机链接及备份前 Git 状态。
- 压缩包 SHA-256：`0d84eb4569714625dd5b802a90c62be1bdea1f205a22fdb0d08ccb443b0cf52a`。
- 创建时已逐项回读校验；回退前仍应重新校验，不能仅依赖这条历史记录。

以后升级前重新创建独立时间戳备份，记录修改范围、文件哈希和链接目标，不能覆盖本次回退基线。后端为内存数据，备份文件不等于持久数据库快照。

## 定向恢复步骤

1. 先确认要恢复整个整合还是单个技能，保存回退时新增的用户工作，并记录当前 Git 状态和本机链接；不要先删除当前目录。
2. 对压缩包运行 `shasum -a 256 <压缩包绝对路径>`，与清单 `archive_sha256` 和上方值核对。只读取清单列出的成员，逐文件核对成员字节的 SHA-256；缺失或不一致则停止。
3. 解压到新建的临时审阅目录，只用于比较，不直接覆盖工作区或用户目录。检查成员路径均为预期的 `workspace/...` 或 `user-config/AGENTS.md`，拒绝绝对路径、`..`、非预期成员或链接条目。
4. 按下表和清单 `source` 字段逐项选择恢复。比较备份、整合后的文件与当前文件，保留整合后新增的无关用户工作；每次只复制已确认的文件。新建但不在清单内的文件（如本指南和最小改动规格）逐项决定保留或移除，不批量删除。
5. 文件恢复后逐个核对哈希。恢复本机链接时先用 `readlink`/`lstat` 检查现有类型与目标：仅替换已确认的技能符号链接；遇到实体目录、非预期链接或其他用户工作则停止核实，不递归删除。回退全局 AGENTS 或 `~/.agents/skills` 链接需要宿主允许的用户目录写权限，不绕过平台审批。
6. 核对恢复范围内的版本、目录、引用和链接，重启后端，再检查接口和只读页面；需要恢复七项旧目录时同时恢复对应 seed 数据和受影响测试，避免新旧映射混用。

| 压缩包内成员 | 原始恢复目标 |
| --- | --- |
| `workspace/skills/gy-<name>/...` | `/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-<name>/...` |
| `workspace/docs/...`、`workspace/apps/...`、`workspace/AGENTS.md`、`workspace/CODEX_EXECUTION_PLAN.md` | `/Users/liguangyao/Desktop/ai/SkillHub/` 下对应相对路径，逐文件恢复 |
| `user-config/AGENTS.md` | `/Users/liguangyao/.codex/AGENTS.md`，不能误写到仓库根 AGENTS |
| 清单 `links`（不是归档内实体文件） | `/Users/liguangyao/.agents/skills/gy-<name>` → `/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-<name>` |

清单保存的七个链接名称为 `gy-project-review`、`gy-release-branch-review`、`gy-requirement`、`gy-code-design`、`gy-minimal-change-plan`、`gy-codecomment`、`gy-git`。恢复其中三个退役入口时先恢复对应仓库源，再恢复链接，防止悬空链接。全局 AGENTS 需要合并保留其他规则；不能为了恢复注释规则覆盖回退时新增的用户配置。本文不提供向工作区或用户目录一键全量覆盖的命令。

## 2026-11-04 整合的定向验证范围

- 四个技能的 frontmatter、版本、显式触发、references 和本机链接；三个退役目录及链接不存在。
- 审查两种模式的证据边界、需求设计/实施授权、最小方案只读/实施区分、普通 Git 与 codereview 流程边界、注释不自动改名。
- 后端目录和受影响前端测试、受影响包类型检查；列表/搜索/预览/详情显示四项和对应版本，退役 slug 不再提供详情。
- 不运行项目级全量构建/测试，不清空现有 seed，不执行真实远端 Git 操作；具体执行结果及未覆盖项以本次执行记录为准。
