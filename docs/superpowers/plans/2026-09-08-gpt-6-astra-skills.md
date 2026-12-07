# GPT-6 Astra 个人 skill 优化实施计划

**目标：** 在保留六个 GY skill 核心分工与显式调用入口的基础上，修复已复现的 Git 行为问题，消除不利于 GPT-6 Astra 的冲突指令，并同步真实技能、规格、后端说明和前端展示。

**依据：** 2026-09-08 会话中的审查结论及用户的实施要求；[GPT-6 Astra 官方指南](https://developers.openai.com/api/docs/guides/latest-model#prompting-best-practices)。这是对现有功能的有界更新。

**约束：** 使用当前工作区的真实 skill 源码，保留既有未提交改动；不提交、推送或切换本项目分支；不运行项目级全量测试或构建；网站继续只读，业务说明来自后端；skill 不自动切换模型。更新说明必须列出用法及实质语义变化。

## 执行项

- [x] Git 执行器：将已复现的推送范围、凭据检测、预览内容和预览后变更问题加入临时仓库回归测试，先确认失败，再修改 `skills/gy-git/scripts/gy_git.py`。preview 支持 remote 和完整审查证据；execute 校验 preview 返回的状态摘要，推送明确 remote/refspec。
- [x] 技能正文：按目标、边界、可观察条件和简洁输出重写六个入口。保留 Requirement 的默认确认门禁；以就绪清单替换主观百分比；统一必要注释和适量验证；补全两种 review 的证据来源。复杂报告和 Git 模式细节按需读 references。
- [x] 同步说明：更新六份 `docs/03-gy-*-skill-spec.md`、Codex 元数据、后端 `seed-data.ts` 的版本、用法、流程与更新说明。新增面向用户的 `docs/07-gpt-6-astra-skill-update.md`，逐项记录语义变化和适用模型说明。
- [x] 前端展示：复用后端 sections，在预览和详情中优先展示本地用法及本次更新；不添加运行、编辑或设置能力，不增加 skill 专属硬编码数据。页面实测后修正窄屏预览隐藏、分类与表格挤压，将窄屏预览放到列表下方。
- [x] 定向验证：六个 skill 格式/链接检查；Git helper 专属测试；技能 API 与前端相关测试；定向类型检查；真实接口与 `/skills`、详情页检查。记录能力评估的证据和限制。

## 协作与验证记录

现有文件基线备份：`/private/tmp/gy-astra-baseline-_dmwo5b1`。Git 执行器与页面数据维护分别处理，写入范围不重叠；交接接口是 preview 的 `snapshot` 和 execute 的 `--expected-snapshot`。Git 行为只在临时仓库及本地 bare remote 验证。

完成 48 项 Git 专属回归、16 项技能 API 测试、9 项技能前端测试，API/Web 类型检查通过。真实列表和六个详情接口通过 HTTP 核对；列表/详情在 1024、1280、1440px 下完成浏览器检查，搜索分类与窄屏详情入口可用。未运行项目级全量测试或生产构建。

复核发现并补测修复两种目标审查证据遗漏及 unborn HEAD 首次提交回归。GPT-6 Astra 的单个 Code Design 场景旧/新版各测一次，两者都遵循项目规则；新版答复更简洁，该样本不能证明整体能力提升。完整变化及验证记录见 `docs/07-gpt-6-astra-skill-update.md`。
