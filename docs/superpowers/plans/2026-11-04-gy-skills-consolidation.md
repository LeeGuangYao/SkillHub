# GY skills 7 → 4 整合执行记录

依据：用户于 2026-11-04 明确批准本聊天中的完整整合方案，并要求先备份、同步 SkillHub 与本机入口、完成定向验证。

## 范围与决定

- 保留现有名称：gy-project-review 2.0.0、gy-code-design 3.0.0、gy-minimal-change-plan 2.0.0、gy-git 2.1.2。
- 将 release 分支取证迁入 Project Review，将需求澄清迁入 Code Design，将必要注释原则迁入全局 AGENTS。
- 迁移并验证后删除 gy-release-branch-review、gy-requirement、gy-codecomment 的有效目录与本机符号链接；不保留调用别名。
- 四项均显式调用，展示名沿用。Git 2.1.2 仅整理说明与共用审查标准，执行器和既有参数保持不变。
- 本次在用户指定的维护源原地修改，保留工作区已有改动。现有技能未跟踪，备份是回退基线；不提交、不推送、不创建工作树替换维护源。
- 仅定向测试、受影响包类型检查与页面检查；不运行项目级全量构建/测试，不清空现有目录数据，不向真实 Git 远端执行操作。

## 备份

- 已创建：`backups/gy-skills-before-consolidation-20261104-130956/snapshot.tar.gz`。
- 清单：同目录 `manifest.json`，包含源文件哈希、本机链接目标与实施前 Git 状态。
- 已重新读取压缩包并逐项核验 61 个文件，含七项技能、文档、数据/测试和全局 AGENTS。

## 执行清单

- [x] 保存并校验完整备份。
- [x] 整合技能正文、参考材料和展示配置。
- [x] 同步后端目录、定向单元测试及页面冒烟用例。
- [x] 同步当前文档并标记退役文档，记录更新/回退方式。
- [x] 验证迁移内容后删除三个旧目录与发现链接，补充全局注释规则。
- [x] 执行格式、引用、版本、安装入口和定向行为/页面验证。
- [x] 独立复核本次增量并记录实际结果。

## 验收场景

只读局部方案、已授权直接实施、本地新文件审查、release 分支贡献与目标侧关联变化、复杂需求设计/自包含交接、Git 普通单次执行、仅注释不改名、四项目录及退役项不存在。

## 结果

已完成整合。四项源目录、版本、API 展示及本机链接一致；三个退役源目录和链接均已移除。全局 AGENTS 仅追加四条必要注释规则，既有规则保留；Git 执行器与原测试文件的 SHA-256 均与备份相同。

### 实际定向验证（2026-11-04）

| 检查 | 命令或方式 | 结果 |
| --- | --- | --- |
| API 目录单测 | `apps/api` 中 `pnpm exec vitest run test/skills.service.spec.ts` | 18/18 通过，含四项版本及三退役 slug/id 不存在 |
| 前端单测 | `apps/web` 中 `pnpm exec vitest run features/skills/__tests__/skill-shell.test.tsx` | 15/15 通过，保留接口数据、空与错误状态覆盖 |
| 类型检查 | 分别在 `apps/api`、`apps/web` 执行 `pnpm exec tsc --noEmit -p tsconfig.json` | 两包通过 |
| 技能格式 | skill-creator 的 `quick_validate.py` 分别检查四个源目录 | 4/4 通过 |
| 引用与安装 | 核对版本、Markdown 本地引用、四个符号链接真实目标及 explicit-only 配置 | 全部一致；三退役项源目录与链接均不存在 |
| Git 专属回归 | `GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null PYTHONDONTWRITEBYTECODE=1 python3 -B skills/gy-git/scripts/gy_git_test.py` | 70/70 通过；使用临时仓库及本机 bare remote，未操作业务远端 |
| 页面冒烟 | `pnpm exec playwright test --config=/tmp/gy-skills-playwright.config.cjs` | 4/4 通过；临时配置复用开发服务，未启用原配置的 build webServer |
| 真实 HTTP | 四项列表/版本、四项详情、三个退役 slug | 列表四项；详情均 200；退役项均 404 |
| 响应式及详情 | Chromium 1024、1280、1440 宽度；最小改动方案详情跳转 | 三宽度文档宽度均等于视口，无横向溢出；跳转成功；无 pageerror |
| 增量检查 | 相对实施前备份的文件差异、定向 `git diff --check`、未跟踪技能/文档空白检查 | 通过；独立复核发现的分类文档误写已纠正并复核关闭 |
| 备份回读 | 压缩包整体及 61 个成员 SHA-256 | 再次校验一致 |

页面截图位于 `output/playwright/gy-skills-1024.png`、`gy-skills-1280.png`、`gy-skills-1440.png` 和 `gy-minimal-detail.png`；已视觉查看 1024、1440 列表及详情。

### 独立技能行为样本

使用独立子代理（GPT-6.1 Sol，局部修改/设计 medium，审查 high）在隔离临时项目执行；未在真实业务项目制造修改：

- 最小改动方案：图片消息兼容请求明确“暂不实施”时只读产出文件与核心代码；随后“按方案直接实现”未重复确认，完成修改，`node --test test.cjs` 3/3 通过。
- Project Review：分别取证 feature 贡献及 release 后续关闭保险逻辑，发现零乘客兜底导致关闭保险仍收 20 的交叉回归；保留 SHA、验证和未真实合并的限制。结束后 refs、分支和工作区未变。
- Code Design：在用户要求只设计、不落盘时保持只读，明确上传/发送成功及失败契约；随后仅输出自包含新会话提示词，没有创建聊天或实施。

这些是定向行为样本，不是多轮统计评测，也不证明总体准确率或速度提升。全局“仅补注释不改名”完成文本和增量校验，未另在真实业务代码执行注释任务。

### 限制与执行说明

- 未运行项目级全量测试、生产构建或安装依赖；未调用清空 seed 接口、提交或推送。
- 本机 UI 工具明确禁止访问 Codex 应用，因此未直接点验 `@GY` 菜单；文件发现入口及显式策略已核验。若客户端仍显示缓存项，需要重新加载客户端后查看。
- 本机无 Playwright CLI 离线缓存，使用已有 Playwright 测试运行器；开发服务通过平台许可仅监听 127.0.0.1。测试临时配置第一次使用了不存在的包级路径，改用已验证的根依赖路径后通过。
- 补充页面检查脚本初次在导航完成前断言 URL；改为等待目标链接与导航完成后通过，未因此修改应用代码。
- 当前文档同步为实际 `review/requirement/standard` 三分类。历史规格仅加退役/历史提示，原正文与备份保持一致。

