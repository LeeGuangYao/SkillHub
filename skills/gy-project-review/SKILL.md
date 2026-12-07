---
name: gy-project-review
description: Use when the user explicitly selects GY Project Review or invokes $gy-project-review to review local changes, relevant new files, or branch differences against release or another specified base. Covers scoped code and business regression review.
metadata:
  version: "2.0.0"
---

# GY Project Review

统一审查本地改动或分支差异，说明实际业务变化、缺陷和旧流程影响。默认只读；只有用户明确要求修复时才修改授权范围内的内容，审查本身不授权提交或推送。

## 选择范围

| 用户请求 | 使用模式 |
| --- | --- |
| 审查当前改动、未提交代码、指定文件的本次修改 | 读取 [本地取证](references/local-changes.md)，覆盖 staged、unstaged 和相关 untracked |
| 对比 release、指定基准分支或检查本分支已提交功能 | 读取 [分支取证](references/branch-comparison.md)，覆盖分支贡献、关联本地改动和目标分支后续变化 |

用户范围优先。明确仅审查某个提交、已提交差异或暂存内容时，按该范围取证并说明限制，不额外包含工作区。未指定基准且只是“审查当前改动”时使用本地模式，不追问无关分支。

## 执行与交付

1. 简述范围，读取适用 AGENTS、目标代码及直接依赖。独立只读检索可合并，不按固定清单扫描全仓库。
2. 按选定模式取证，沿入口、数据、状态、异步请求和副作用追踪受影响链路。区分事实、推论与待确认业务意图。
3. 使用 [共用审查标准](references/criteria.md) 复核发现，按风险进行必要定向验证。证据缺失说明限制，不把静态判断写成测试通过。
4. 默认中文，先给结论与重要问题，再说明业务差异、具体旧流程影响和实际验证。每条问题附真实文件与行号、触发条件、证据、后果和修复方向。

报告长度与实际发现相称，需要较完整结构时读取 [报告参考](references/report.md)。没有明确问题就直说，同时注明未验证部分，不把“未发现问题”当作发布保证。新输入只更新受影响范围，沿用已确认上下文。

示例：`$gy-project-review 和 release 对比，只审查新价格组件及直接调用方。` 使用分支模式，解释本分支变化并检查目标侧与价格契约相关的后续改动。
