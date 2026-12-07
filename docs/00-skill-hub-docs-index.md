# Skill Hub 收缩版文档索引

本组文档已按最新约束收紧：第一版做个人使用的技能管理 MVP，并新增一个只读本地 MCP 工作台。Skill Hub 页面不创建、不编辑、不运行 skill，不接 GitHub，不做真实审查执行，不做设置、文档、运行、编辑等扩展入口；仓库内可以维护本机真实 Codex skill 源文件，并作为后端只读展示数据来源。MCP 范围仅限 `gy-workspace-dashboard-mcp`：页面通过后端转发真实执行只读工具，Codex 也可以直接配置调用。

## 当前边界

- 只做个人版。
- 界面和说明内容使用中文；已注册的 `GY ...` skill 名称保留原始英文与大小写。
- 页面以方向 1：Engineering Console 为基础。
- 首页保留技能管理主链路，并新增 `MCP` 菜单进入只读工作台。
- 前端所有展示内容必须来自后端接口。
- 第一版可以使用后端 seed 示例数据，但不能在前端硬编码假数据。
- seed 示例数据必须有清理机制，后续上线或接真实数据前清空。
- 个人 skill 统一使用内部名 `gy-<name>`、展示名 `GY <Name>`，仓库源码通过 `~/.agents/skills` 符号链接供 Codex 发现。

## 文档列表

1. `01-product-scope.md`
   - 收缩后的产品定位、MVP 范围、非目标、成功标准。

2. `02-tech-stack-and-architecture.md`
   - 前后端技术栈、数据模型、API 边界和当前内存目录说明。

3. `03-gy-project-review-skill-spec.md`
   - `GY Project Review` 2.0.0：本地改动和分支对比审查。

4. `03-gy-code-design-skill-spec.md`
   - `GY Code Design` 5.0.0：需求澄清、设计与验收。所有改动先给方案，等用户明确确认后实施。

5. `03-gy-minimal-change-plan-skill-spec.md`
   - `GY 最小改动方案 · gy-minimal-change-plan` 3.0.0：先给出改动文件和关键代码，等待用户后续确认后实施。

6. `03-gy-git-skill-spec.md`
   - `GY Git` 2.1.2：既有参数、确定性执行器、推送、合并与安全恢复。

7. `03-gy-prompt-design-skill-spec.md`
   - `GY Prompt Design` 1.0.0：生成、优化、评审提示词及模板，保留意图、范围与授权，按需使用六类参考。

8. `04-frontend-page-design.md`
   - Engineering Console 页面结构、中文 UI 规范和视觉方向。

9. `05-codex-implementation-plan.md`
   - MVP 分阶段执行计划；当前目录同步不新增数据库迁移。

10. `06-questions-and-recommendations.md`
   - 已回答问题、当前建议与后续扩展顺序。

11. [08-gy-skills-consolidation.md](08-gy-skills-consolidation.md)
    - 当前技能入口、退役能力承接、维护规则、模型升级验证和备份回退。

12. `seed-data.md`
    - 当前只读目录、数据刷新与开发接口边界。

13. [GY Push](03-gy-push-skill-spec.md)
    - 推送当前分支已有的提交，再打开飞书和 Jenkins 发布选择页。

14. [GY Test Cases](03-gy-test-cases-skill-spec.md)
    - 根据功能或代码改动，在当前对话生成逐步手工测试用例。

15. [GY Weekly Report](03-gy-weekly-report-skill-spec.md)
    - 按项目整理周报，也可直接从手改稿定稿并复制到邮件。

历史模型更新记录保留在 [07-gpt-6-astra-skill-update.md](07-gpt-6-astra-skill-update.md)，仅代表原日期的版本与验证。退役规格由整合指南提供追溯，不列为当前技能入口。

## 推荐执行方式

先实现一个真实可运行的技能管理页：

1. 后端提供技能列表和详情接口。
2. 后端当前用内存 Map 加载八项真实 skill 的只读映射。
3. 前端只调接口，不写死展示内容。
4. 完成搜索、分类筛选、选中预览、详情查看。
5. MCP 第一阶段只做 workspace dashboard，只读执行，不扩展成通用 MCP 管理器。
