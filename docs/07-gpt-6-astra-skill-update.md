# GPT-6 Astra 个人 skill 更新说明

> **历史记录提示（2026-11-04）：** 当前已整合为四个显式技能入口；三项退役，模型升级先验证代表场景，不固定模型。当前版本、能力承接与回退见 [GY skills 整合指南](08-gy-skills-consolidation.md)。下文保留原日期、原模型和原验证口径，不代表现行入口或本次检查结果。

更新日期：2026-09-08。范围为六个真实 GY skill、Codex 展示元数据、六份规格、后端只读目录和前端技能预览/详情。

> **2.1.1 后续更新（2026-09-15）：** GY Git 补齐首次按需权限申请、30 秒工具等待、普通 Git 启动例外与耗时口径。实际执行器及“先获取最新目标再合并”行为保留，skill 不自动切换模型或关闭审批。SkillHub 的“执行与耗时”来自后端说明；现行契约见 [GY Git 内容规格](03-gy-git-skill-spec.md)。下方旧版记录保留原日期和验证口径。

> **后续更新（2026-09-15）：** GY Git 已升级到 `2.1.0`。普通 `commit`、`push` 和 `push merge <target>` 只调用一次 `run`；显式 `codereview` 才使用 `preview --review` 与 `execute --review --expected-snapshot`。push-merge 会 fetch 最新 target，以 ff-only 更新目标后再合并 source。现行契约以 [GY Git 内容规格](03-gy-git-skill-spec.md) 为准；下文保留的是 2026-09-08 初始 Astra 迁移及 2.0.0 验证记录，不代表当前执行入口。

## 优化依据

GPT-6 Astra 的官方指南建议明确指令优先级、沿用用户授权与上下文、让验证规模匹配风险，并避免重复询问和过度测试。本次据此消除冲突约束，使用可观察的条件与证据定义完成标准，保留模型在授权范围内的判断空间。[官方指南](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices)

本次调整没有配置或自动切换模型。请在 Codex 的模型选择中使用 GPT-6 Astra；`metadata.target_model` 只是说明字段。没有评测数据支持“准确率提升多少”或“速度提升多少”的结论。

## 使用方法

内部名称与显示名称均保留，仍需显式调用：CLI / IDE 使用 `$gy-<name>`；桌面端输入 `@gy` 后选择对应的 `GY ...` skill，再写需求或操作参数。

| 技能 | 示例 | 仍然保留的核心用途 |
| --- | --- | --- |
| GY Project Review | `$gy-project-review 检查当前本地改动` | 默认只读审查，不自行修复 |
| GY Release Branch Review | `$gy-release-branch-review 对比 release` | 说明功能差异、业务用途与旧功能影响 |
| GY Requirement | `$gy-requirement 调整保存按钮的提交行为` | 默认同一会话先给计划，明确确认后实施 |
| GY Code Design | `$gy-code-design 设计导出功能，交给新会话实施` | 当前会话设计，输出可复制的实施提示词 |
| GY codeComment | `$gy-codecomment 检查本次新增和修改的代码` | 添加必要注释，保留行为和公共契约 |
| GY Git | `$gy-git push merge develop codereview` | 按用户指定参数提交、推送或合并，审查可选 |

GY Git 的 `commit`、`push`、`push merge <目标分支>`、`codereview` 参数不变，`push` 仍包含提交。只选择 GY Git、没有指定操作时显示帮助；默认提示不再预填向 develop 合并。

若直接调用 Python helper，`execute` 新增必需参数 `--expected-snapshot`，值必须来自相同仓库和参数的一次 preview。只通过 skill 调用时由 Codex 处理，不需要手工传 token。详细参数见 [执行说明](../skills/gy-git/references/execution.md)。

## 逐项变化及与原意的关系

| 技能与版本 | 调整内容 | 对原意的影响 |
| --- | --- | --- |
| GY Project Review 1.3.0 → 1.4.0 | 读取相关未跟踪文件内容，区分暂存版本与工作区最终版本；每个发现必须有触发条件、证据和具体后果；长报告模板移到 references | 加强证据和减少误报，保留默认只读审查 |
| GY Release Branch Review 1.0.0 → 1.1.0 | 固定 base、HEAD、merge-base SHA；说明未 fetch 的时效限制；补查目标分叉后的关联变化 | 加强比较完整性，保留默认 release、只读和业务解释用途 |
| GY Requirement 2.0.0 → 3.0.0 | 用目标、范围、验收、证据及关键未知项清单替换主观“90%准备度”；关联问题可成组询问；非实质计划润色不使授权失效 | **实质流程调整**。默认“计划后明确确认”仍保留；用户明确指定的流程和项目规则优先 |
| GY Code Design 1.0.0 → 2.0.0 | 取消对所有新增/修改变量和方法强制写中文注释；按项目语言添加必要注释；低风险修改可用静态/人工核对；简单交接无需额外文档 | **实质约束调整**。保留设计与新会话交接，不在当前会话默认修改业务代码 |
| GY codeComment 1.0.0 → 1.1.0 | 自动改名仅限能证明安全的非导出局部符号；公共名称、字段、模板或动态引用默认只建议；不逐一列出所有未注释变量 | **收紧自动修改范围**，落实原有“不改变行为”的意图 |
| GY Git 1.1.0 → 2.0.0 | preview/execute 绑定快照；显式 remote/refspec 推送；扫描暂存、差异和待推历史中的既有敏感规则；补充新文件和完整审查证据；状态变化后允许重预览 | **实质执行契约调整**。公开参数及提交/推送/合并分工保留；直接 helper 调用需迁移 |

Requirement 的默认确认门禁没有删除；Code Design 的交接没有变成自动执行。用户将生成的实施提示词发送到新会话后，才由新会话按其中的明确授权实施。仅生成提示词不会创建新任务。

## Git 执行细节

- 状态稳定时，普通模式仍是一份 preview 加一次 execute；不再将“两次调用”设为遇到状态变化也不能突破的限制。`codereview` 可补充必要的只读证据和定向验证。
- 推送指定 remote 和分支 refspec，并排除配置造成的 matching、mirror、附带标签或递归推送扩展；多 push URL 等无法确定单一目标的配置会阻止执行。
- 凭据扫描采用已有的敏感路径、私钥标记和高置信度规则，扩展到暂存内容、删除差异和待推提交历史；不会因预览截断或文件超过显示预算而跳过扫描。这不是通用的秘密检测器。
- 正常 preview 不联网，待推范围依据本地 tracking ref；没有基准时检查待发布的完整本地历史。本地 tracking ref 不是实时远端保证；需要新基准时在授权范围内获取指定分支并重新预览。
- 合并前获取指定目标分支。如果发现预览之外的变化，保留已完成的源分支提交/推送，返回 partial，再重新预览和必要补审。不能把 partial 描述为全部完成或全部回滚。
- 快照用于执行前一致性检查，不是并发锁或原子事务。Git hooks 和并发进程可能改变后续状态；冲突、推送失败和恢复结果以实际 JSON 为准。

## 网站与真实 skill 同步

真实维护源仍是 `skills/gy-*`，本机发现入口仍为 `~/.agents/skills/gy-*` 符号链接；六个 `agents/openai.yaml` 保留 `allow_implicit_invocation: false`。

后端 `apps/api/src/seed/seed-data.ts` 同步六个版本、用途、流程、注意事项和更新说明，来源仍为 `manual`。前端直接渲染 API sections，在预览和详情中提前展示“本地触发方式”与“本次更新”，详情不重复显示这两项。页面仍是只读说明，不新增执行或编辑入口。

页面在较窄窗口将预览移到列表下方，避免三列互相挤压；原先小于 1120px 隐藏预览造成的详情入口缺失一并修正。宽屏仍保留右侧预览。

后端增加了版本与真实 `SKILL.md` 的一致性检查；前端测试使用目录数据并覆写说明字段，确认页面显示的是接口返回值，减少多份过时说明。

## 验证记录

- 技能 API 定向测试：16 项通过，覆盖目录、筛选、详情、版本及使用/更新说明。
- 技能前端定向测试：9 项通过，覆盖接口展示、调用/更新信息顺序与去重、搜索分类及空/错误状态。
- GY Git 专属回归：48 项通过。新增行为用例先复现失败再修复，包含推送范围、凭据、快照、目标分叉与落后状态、首次提交和失败恢复；只使用临时仓库与本机 bare remote。
- 六个 skill 格式校验通过；全部 references 存在；六个本机符号链接均指向仓库维护源。
- API 与 Web 各自的 TypeScript 检查通过；本次受影响的已跟踪文件通过 `git diff --check`。
- 真实 HTTP 接口：列表及六个详情均返回 200，版本与 `SKILL.md` 一致，包含本地调用及更新说明。
- 浏览器检查：列表/详情在 1024、1280、1440px 下无页面横向溢出；1280/1024px 的表格内容宽度未超过容器；搜索与分类、选中预览、窄屏进入详情均可用；详情说明顺序正确、无重复标题，未记录到浏览器错误。
- 未运行项目级全量测试或生产构建；页面检查使用本地开发进程。终端 Playwright CLI 因包源不可达未运行，改用已连接浏览器完成同一检查。

可复现的定向命令：

```text
# 仓库根目录，Git 用例内部只操作临时仓库
GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null PYTHONDONTWRITEBYTECODE=1 python3 -B skills/gy-git/scripts/gy_git_test.py

# apps/api
pnpm exec vitest run test/skills.service.spec.ts
pnpm exec tsc --noEmit --incremental false -p tsconfig.json

# apps/web
pnpm exec vitest run features/skills/__tests__/skill-shell.test.tsx
pnpm exec tsc --noEmit --incremental false -p tsconfig.json
```

另使用 GPT-6 Astra 对相同“按钮文字替换，设计后交给新会话”场景各执行一次旧版与新版 Code Design。两次都遵守项目规则，没有修改源代码或要求为文案变化补测试；新版样本交接更简洁且自包含。这仅验证该场景的指令表现，不能外推为模型整体能力或其他技能的通过率。
