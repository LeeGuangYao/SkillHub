# Skill Hub 收缩版文档索引

本组文档已按最新约束收紧：第一版只做个人使用的技能管理 MVP，不真实创建 `SKILL.md`，不接 GitHub，不接 MCP，不做真实审查执行，不做设置、文档、运行、编辑等扩展入口。

## 当前边界

- 只做个人版。
- 只使用中文界面和中文内容。
- 页面以方向 1：Engineering Console 为基础。
- 首页只保留技能管理主链路。
- 前端所有展示内容必须来自后端接口。
- 第一版可以使用后端 seed 示例数据，但不能在前端硬编码假数据。
- seed 示例数据必须有清理机制，后续上线或接真实数据前清空。

## 文档列表

1. `01-product-scope.md`
   - 收缩后的产品定位、MVP 范围、非目标、成功标准。

2. `02-tech-stack-and-architecture.md`
   - 收缩后的前后端技术栈、数据模型、API 边界、seed 数据规则。

3. `03-project-review-skill-spec.md`
   - 第一版中“项目审查”只作为示例技能内容，不生成真实技能，也不执行审查。

4. `04-frontend-page-design.md`
   - 按 Engineering Console 收紧后的页面结构、要删除的元素、中文 UI 规范和新设计方向。

5. `05-codex-implementation-plan.md`
   - 给 Codex 分阶段执行的 MVP 实现计划。

6. `06-questions-and-recommendations.md`
   - 已回答问题、当前建议、后续扩展顺序。

## 推荐执行方式

先实现一个真实可运行的技能管理页：

1. 后端提供技能列表和详情接口。
2. 数据库用 seed 填入少量示例 skill。
3. 前端只调接口，不写死展示内容。
4. 完成搜索、分类筛选、选中预览、详情查看。
5. 最后再考虑新增、编辑、导出、MCP 和审查执行。
