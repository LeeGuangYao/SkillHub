# GY Git 普通模式单次执行计划

> 执行方式：使用 superpowers:subagent-driven-development 将执行器、SkillHub 展示及技能源说明分为独立任务，最后统一检查。当前已有未提交内容，使用完整工作文件的临时副本实施和验证，按原始 SHA 核对后仅写回本次修改。

**用户确认：** 2026-09-15，用户明确“确认按这个方案更新，同时要更新 skillhub 的前后端，以及实际 codex 调用的指令”。无需再次确认实施。

**目标：** 普通 `$gy-git push merge develop` 只调用一次固定执行器；更新、合并并推送 develop 前先拉取最新目标；Codex 入口及 SkillHub 前后端保持一致。

**架构：** 保留原用户命令，普通模式路由到 `run`；审查模式使用 `preview --review` 和 `execute --review --expected-snapshot`。安全扫描按新增对象批量读取、路径按提交检查；snapshot 绑定逻辑状态。SkillHub 仅展示说明，不增加 Git 执行 API/按钮。

**技术栈：** Python 3 标准库与 Git；NestJS/TypeScript 后端；React/Next.js 前端；unittest 与定向 Vitest。

**依据：** 真实执行记录与只读性能复现；维护后的行为规范见 [GY Git 内容规格](../../03-gy-git-skill-spec.md)。旧版同一提交历史扫描耗时 52.481 秒、启动 2,161 次 Git 进程；干净 preview 耗时 3.180 秒。

## 全局约束

- 保留用户所有已有改动；本次不提交、不推送真实仓库，不运行项目级全量测试/构建。
- 版本同步为 2.1.0；保留 skill slug、展示名及显式发现策略，唯一维护源仍为仓库 `skills/gy-git`。
- 普通模式不做业务语义审查、项目测试、完整 diff 输出或临时 Git 编排。
- 冲突、不明确 remote、真实内容变化、敏感新增内容仍阻塞；不强推、不 reset、不自动 stash，不绕过 hooks。
- 合并顺序固定：push source → fetch target → switch target → ff-only 更新 → merge source → push target → restore source。

## 任务 1：执行器与回归

**文件：** `skills/gy-git/scripts/gy_git.py`、`gy_git_test.py`。

- [x] 先补回归并验证旧实现失败：直接 `run`；既有 `.env` 不误拦；index 缓存刷新不失效；普通模式远端目标前进一次完成；review 目标变化阻塞；新内容安全门禁；批量进程数与总输出预算。
- [x] 实现 `run --mode {commit,push,push-merge}`，无 message 时依据文件路径/数量生成朴素说明；无需模型预览快照。
- [x] 历史对象批量读取，逐提交检查路径和中间提交；保守处理未知基线/浅边界，不扫描继承不变的 `.env`。
- [x] snapshot 排除原始 index 缓存及无关 refs，只读取本次变化文件；提交前核对变化集合。
- [x] 区分 ordinary/review 的目标更新策略，保留明确 refspec、失败恢复和各阶段计时。
- [x] 运行 helper 回归（仅此脚本测试，临时本地仓库）；后续改动只复跑新增及受影响测试，报告准确结果。

## 任务 2：SkillHub 前后端

**文件：** `apps/api/src/seed/seed-data.ts` 的 GY Git 项、相应服务测试、技能预览/详情组件与定向组件测试；必要时同步 `docs/seed-data.md`。

- [x] 更新版本、摘要、触发用法、流程、更新说明：普通单次 run、审查独立、先更新目标再合并。
- [x] 前端从后端 sections 读取可复制/可阅读命令说明；不硬编码 GY Git 业务内容、不增加执行按钮。
- [x] 先新增/更新定向行为测试，再改相关组件；验证 API 数据和预览/详情真实显示及一致性。
- [x] 仅运行对应服务、组件的 Vitest，不执行全项目构建/测试。

## 任务 3：技能入口与说明

**文件：** `SKILL.md`、`agents/openai.yaml`、`references/execution.md`、`references/review.md`、`docs/03-gy-git-skill-spec.md`；在 `docs/07-gpt-6-astra-skill-update.md` 标注 GY Git 后续更新，保留原迁移记录。

- [x] 普通模式在入口直接给出 run 命令；无需额外读取 execution reference 或 helper 源码，无操作仍只显示帮助。
- [x] codereview 才加载审查参考并获取完整证据，execute 明确传入 `--review`；来源/目标变化时补审。
- [x] 同步 Codex 默认提示；保留 `~/.agents/skills/gy-git` 到维护源的已有链接。
- [x] 验证 CLI help 与说明匹配、frontmatter 合法，并对普通调用做独立行为演练。

## 统一收尾

- [x] 对本次变化做独立检查，修复可执行问题；不审查无关用户改动。
- [x] 对比原始 SHA，将修改内容写回真实维护源；源文件并发变化时先合并，禁止覆盖。
- [x] 核对真实 Codex 链接读取到新入口；后端/前端从更新后的维护源读取到 2.1.0 说明。
- [x] 用只读真实提交扫描比较耗时，保持业务仓库干净；记录实际测试与性能数据。

## 执行记录

- 2026-09-15：已核对 `~/.agents/skills/gy-git` 指向维护源。基线：旧历史扫描 52.481 秒 / 2,161 次 Git 进程，干净 preview 3.180 秒；用户方案已确认。

- 2026-09-15：普通调用独立演练通过：读取新 SKILL.md 后仅一次 `run`，本地 bare 远端 develop 先有新提交，执行器获取最新目标后合并并推送、恢复源分支且工作区干净。
- 2026-09-15：同一真实提交只读扫描为 0.3708 秒 / 5 次 Git 进程，无敏感内容误拦，业务仓库前后状态一致。此数值只衡量历史扫描，不代表网络推送总耗时。
- 2026-09-15：API `skills.service.spec.ts` 16 项通过；前端 `skill-shell.test.tsx` 11 项通过。浏览器验证列表预览与详情取到后端 2.1.0 数据；在 1024px / 1280px 下整页不溢出，长命令保留代码区内部滚动。独立 UI 检查通过。
- 2026-09-15：helper 最初 9 项新增回归均在旧实现失败；初版实现的 57 项测试通过，随后新增 8 项安全回归与 8 项受影响测试通过。独立检查发现并发暂存范围、已推送状态保留、暂存净变化消除共三项问题，已新增 4 条失败回归（源/目标配置失败分别覆盖），修复后加 6 条受影响用例共 10 项通过，用时 42.044 秒。最终版本未重新跑全套；测试数字按实际验证阶段分别记录。

- 2026-09-15：三项执行器发现经独立最小复现关闭，共 4 个场景通过（范围外并发暂存、正常净零暂存、源/目标推送后配置失败）；仅操作独立临时仓库。
- 2026-09-15：按原始 SHA 核对后写回实际 SkillHub 维护源，共 15 个文件；写回后 SHA 全部匹配，其他原有文件无变化。未提交或推送此实现。
- 2026-09-15：通过真实 `~/.agents/skills/gy-git` 链接读取 2.1.0，并验证 `run --help` 参数。原公开命令 `$gy-git push merge develop` 保持不变。
- 2026-09-15：停止临时副本的开发服务，从实际 SkillHub 目录启动 API（127.0.0.1:3001）与前端（127.0.0.1:3175）。浏览器实际详情页确认版本、普通一次 run、review 独立流程和最新目标更新顺序均生效。
- 验证范围：helper 回归及独立行为演练、API 16 项、前端 11 项、浏览器页面；未执行项目级全量测试或构建。
