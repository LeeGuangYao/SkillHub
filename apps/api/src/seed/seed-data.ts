import type { SkillCategoryDto, SkillDetailDto } from "@skillhub/shared";

export const seedCategories: SkillCategoryDto[] = [
  {
    id: "cat_review",
    name: "审查",
    slug: "review",
    sortOrder: 10
  }
];

const [reviewCategory] = seedCategories;

if (!reviewCategory) {
  throw new Error("Skill categories are incomplete.");
}

export const seedSkills: SkillDetailDto[] = [
  {
    id: "skill_project_review",
    name: "项目审查",
    slug: "project-review",
    summary: "辅助 Codex 重点审查当前项目的未提交代码和暂存代码，输出影响范围、风险、建议和验证点。",
    category: reviewCategory,
    status: "ready",
    version: "1.3.0",
    source: "manual",
    updatedAt: "2026-06-30T00:00:00.000Z",
    usageScenarios: [
      "提交代码前需要审查当前工作区的未提交代码",
      "想用 @project-review 检查当前项目未提交代码",
      "需要确认新增交互、接口、状态或渲染逻辑是否影响原行为",
      "需要整理风险、建议和验证点，方便人工确认"
    ],
    outputSummary: [
      "结论摘要",
      "高风险问题",
      "中低风险问题",
      "影响范围",
      "对原逻辑的影响",
      "兼容性风险",
      "建议和验证点"
    ],
    notes: [
      "默认只审查，不自动修改文件",
      "审查重点是当前工作区的未提交代码和暂存代码",
      "不能声称测试通过，除非真实运行并看到结果",
      "重大产品逻辑和业务规则仍需人工确认"
    ],
    workflowSteps: [
      {
        id: "project-review-step-1",
        sortOrder: 1,
        title: "读取项目背景",
        description: "读取 AGENTS.md、README 和项目要求的相关文档，先明确项目边界和本地规则。"
      },
      {
        id: "project-review-step-2",
        sortOrder: 2,
        title: "审查未提交代码",
        description: "通过 git status、git diff --stat、git diff 和 git diff --cached 聚焦未提交代码和暂存代码。"
      },
      {
        id: "project-review-step-3",
        sortOrder: 3,
        title: "识别交互链路",
        description: "检查点击、输入、筛选、提交、跳转、异步请求、状态更新和渲染条件。"
      },
      {
        id: "project-review-step-4",
        sortOrder: 4,
        title: "影响分析",
        description: "按页面、组件、接口、状态、样式、共享函数和数据结构总结影响范围。"
      },
      {
        id: "project-review-step-5",
        sortOrder: 5,
        title: "风险检查",
        description: "检查原逻辑回归、空引用、运行时报错、兼容性、样式溢出和验证缺口。"
      },
      {
        id: "project-review-step-6",
        sortOrder: 6,
        title: "输出结论",
        description: "按严重程度输出风险、建议、验证点和需要人工确认的问题。"
      }
    ],
    sections: [
      {
        id: "project-review-section-overview",
        sortOrder: 1,
        title: "概览",
        content: "项目审查用于辅助 Codex 按固定链路重点审查当前项目的未提交代码和暂存代码。Skill Hub 展示的是本机真实 project-review skill 的说明；真实 skill 已安装在本机 Codex skills 目录。"
      },
      {
        id: "project-review-section-trigger",
        sortOrder: 2,
        title: "本地触发方式",
        content: "安装到本机后，推荐使用：@project-review 检查当前项目未提交代码。也可以输入 project-review 检查未提交改动，或使用 project-review 做项目审查。"
      },
      {
        id: "project-review-section-workflow",
        sortOrder: 3,
        title: "工作流程",
        content: "先读取项目背景，再通过 git status、git diff --stat、git diff 和 git diff --cached 审查未提交代码和暂存代码，随后识别交互链路、总结影响范围、检查原逻辑影响、空引用、运行时报错和兼容性风险。"
      },
      {
        id: "project-review-section-output",
        sortOrder: 4,
        title: "输出结构",
        content: "输出包含结论摘要、高风险问题、中低风险问题、影响范围、对原逻辑的影响、兼容性风险、建议、验证点和需要人工确认的问题。"
      },
      {
        id: "project-review-section-focus",
        sortOrder: 5,
        title: "检查重点",
        content: "重点关注未提交代码是否影响页面、组件、接口、状态和样式；共享函数或公共组件是否改变原逻辑；可选字段、空数组、缺失字段、空引用、异步副作用、路径大小写和响应式布局是否有风险。"
      },
      {
        id: "project-review-section-notes",
        sortOrder: 6,
        title: "注意事项",
        content: "默认只审查，不自动修改文件。用户明确要求修复后，Codex 才进入修改流程。没有运行测试就不能声称测试通过，没有证据不下结论。"
      }
    ]
  }
];
