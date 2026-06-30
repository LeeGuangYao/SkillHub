import type { SkillCategoryDto, SkillDetailDto } from "@skillhub/shared";

export const seedCategories: SkillCategoryDto[] = [
  {
    id: "cat_review",
    name: "审查",
    slug: "review",
    sortOrder: 10
  },
  {
    id: "cat_requirement",
    name: "需求",
    slug: "requirement",
    sortOrder: 20
  },
  {
    id: "cat_debug",
    name: "排查",
    slug: "debug",
    sortOrder: 30
  },
  {
    id: "cat_release",
    name: "发布",
    slug: "release",
    sortOrder: 40
  }
];

const [reviewCategory, requirementCategory, debugCategory, releaseCategory] =
  seedCategories;

if (!reviewCategory || !requirementCategory || !debugCategory || !releaseCategory) {
  throw new Error("Seed categories are incomplete.");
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
    source: "seed",
    updatedAt: "2026-06-29T09:41:00.000Z",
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
        content: "项目审查用于辅助 Codex 按固定链路重点审查当前项目的未提交代码和暂存代码。Skill Hub 第一版只展示该 workflow 的说明；真实可用的 skill 位于本机 Codex skills 目录。"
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
      },
      {
        id: "project-review-section-roadmap",
        sortOrder: 7,
        title: "后续计划",
        content: "后续可以考虑从真实 skill 自动同步展示内容，但第一版采用人工同步：先维护本机真实 skill，再同步 Skill Hub seed 示例说明。"
      }
    ]
  },
  {
    id: "skill_requirement_breakdown",
    name: "需求拆解",
    slug: "requirement-breakdown",
    summary: "把模糊需求拆成目标、边界、数据、交互、验收标准和分阶段执行项。",
    category: requirementCategory,
    status: "draft",
    version: "0.9.1",
    source: "seed",
    updatedAt: "2026-06-09T14:18:00.000Z",
    usageScenarios: [
      "需求描述较大或不够清晰",
      "需要确认第一版范围与非目标",
      "需要把想法拆成可执行任务"
    ],
    outputSummary: [
      "目标和用户路径",
      "MVP 范围",
      "非目标清单",
      "关键问题",
      "验收标准"
    ],
    notes: [
      "先确认用户价值，再拆实现任务",
      "明确不做什么，避免第一版膨胀"
    ],
    workflowSteps: [
      {
        id: "requirement-breakdown-step-1",
        sortOrder: 1,
        title: "澄清目标",
        description: "确认需求服务的对象、使用场景和成功标准。"
      },
      {
        id: "requirement-breakdown-step-2",
        sortOrder: 2,
        title: "收敛边界",
        description: "拆分必须做、可以后做和明确不做的内容。"
      },
      {
        id: "requirement-breakdown-step-3",
        sortOrder: 3,
        title: "形成任务",
        description: "把需求转为可实现、可验证、可排序的任务。"
      }
    ],
    sections: [
      {
        id: "requirement-breakdown-section-overview",
        sortOrder: 1,
        title: "概览",
        content: "需求拆解适合在实现前使用，帮助把开放问题变成清晰的工程任务。"
      },
      {
        id: "requirement-breakdown-section-roadmap",
        sortOrder: 2,
        title: "后续计划",
        content: "后续可以接入模板化输出，但第一版只展示说明内容。"
      }
    ]
  },
  {
    id: "skill_bug_analysis",
    name: "缺陷排查",
    slug: "bug-analysis",
    summary: "沿事件、数据、状态、渲染、网络和副作用链路定位问题，先找证据再给修复建议。",
    category: debugCategory,
    status: "ready",
    version: "1.1.0",
    source: "seed",
    updatedAt: "2026-06-05T16:32:00.000Z",
    usageScenarios: [
      "页面行为与预期不一致",
      "接口数据正确但渲染异常",
      "状态更新、样式或第三方组件造成问题"
    ],
    outputSummary: [
      "现象复现",
      "证据链路",
      "最小根因",
      "排除项",
      "修复建议"
    ],
    notes: [
      "未闭环根因前不要反复试修复方案",
      "每一步都区分事实、推论和猜测"
    ],
    workflowSteps: [
      {
        id: "bug-analysis-step-1",
        sortOrder: 1,
        title: "复现现象",
        description: "记录触发条件、实际结果、预期结果和稳定复现路径。"
      },
      {
        id: "bug-analysis-step-2",
        sortOrder: 2,
        title: "追踪链路",
        description: "按事件、数据、组件状态、DOM、样式和网络请求逐层验证。"
      },
      {
        id: "bug-analysis-step-3",
        sortOrder: 3,
        title: "确认根因",
        description: "找到能解释全部现象的最小原因，并列出已排除项。"
      }
    ],
    sections: [
      {
        id: "bug-analysis-section-overview",
        sortOrder: 1,
        title: "概览",
        content: "缺陷排查强调证据优先，避免在缺少根因的情况下猜测式修改。"
      },
      {
        id: "bug-analysis-section-focus",
        sortOrder: 2,
        title: "检查重点",
        content: "重点关注问题发生在哪一层、输入输出是否符合预期、是否存在异步时序或副作用。"
      }
    ]
  },
  {
    id: "skill_release_summary",
    name: "发布总结",
    slug: "release-summary",
    summary: "整理发布范围、质量结果、风险、回滚准备和后续跟进事项。",
    category: releaseCategory,
    status: "archived",
    version: "0.8.0",
    source: "seed",
    updatedAt: "2026-05-28T10:07:00.000Z",
    usageScenarios: [
      "发布前需要统一信息",
      "发布后需要沉淀问题和经验",
      "需要给团队同步本次发布影响"
    ],
    outputSummary: [
      "发布范围",
      "验证结果",
      "风险与回滚方案",
      "遗留问题",
      "后续行动"
    ],
    notes: [
      "归档状态表示该说明暂不作为推荐工作流",
      "不要把发布总结伪装成真实运行记录"
    ],
    workflowSteps: [
      {
        id: "release-summary-step-1",
        sortOrder: 1,
        title: "整理范围",
        description: "列出本次发布包含的功能、修复和配置变更。"
      },
      {
        id: "release-summary-step-2",
        sortOrder: 2,
        title: "汇总验证",
        description: "记录已完成的验证、未覆盖风险和需要关注的指标。"
      },
      {
        id: "release-summary-step-3",
        sortOrder: 3,
        title: "输出跟进",
        description: "明确回滚准备、监控重点和发布后行动项。"
      }
    ],
    sections: [
      {
        id: "release-summary-section-overview",
        sortOrder: 1,
        title: "概览",
        content: "发布总结用于把发布相关信息整理成统一说明，便于回顾和交接。"
      },
      {
        id: "release-summary-section-roadmap",
        sortOrder: 2,
        title: "后续计划",
        content: "后续可结合真实发布流程扩展，目前仅作为示例技能说明。"
      }
    ]
  }
];
