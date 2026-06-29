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
    summary: "对项目或变更进行全面审查，识别风险、质量问题与改进机会，输出结构化结论与建议。",
    category: reviewCategory,
    status: "ready",
    version: "1.2.0",
    source: "seed",
    updatedAt: "2026-06-12T09:41:00.000Z",
    usageScenarios: [
      "代码变更需要全面审查",
      "发布前质量与风险把控",
      "架构或模块级别的变更分析",
      "团队内技术决策的依据补充"
    ],
    outputSummary: [
      "变更概览",
      "问题清单（按严重度分类）",
      "风险与影响分析",
      "改进建议与行动项",
      "总体结论"
    ],
    notes: [
      "确保上下文信息完整以获得准确评估",
      "结合团队规范与项目实际情况判断",
      "重大风险需人工复核与确认"
    ],
    workflowSteps: [
      {
        id: "project-review-step-1",
        sortOrder: 1,
        title: "收集上下文",
        description: "理解变更范围、业务背景、相关模块和预期结果。"
      },
      {
        id: "project-review-step-2",
        sortOrder: 2,
        title: "静态检查",
        description: "检查代码质量、规范一致性、边界处理和潜在缺陷。"
      },
      {
        id: "project-review-step-3",
        sortOrder: 3,
        title: "风险评估",
        description: "分析安全、性能、兼容性、可维护性和回归风险。"
      },
      {
        id: "project-review-step-4",
        sortOrder: 4,
        title: "影响分析",
        description: "梳理依赖关系、数据流、接口契约和用户可见影响。"
      },
      {
        id: "project-review-step-5",
        sortOrder: 5,
        title: "结论输出",
        description: "给出审查结论、优先级和建议行动项。"
      }
    ],
    sections: [
      {
        id: "project-review-section-overview",
        sortOrder: 1,
        title: "概览",
        content: "项目审查用于在提交、合并或发布前系统性检查变更质量，帮助识别可能影响稳定性、可维护性和用户体验的问题。"
      },
      {
        id: "project-review-section-focus",
        sortOrder: 2,
        title: "检查重点",
        content: "重点关注变更范围是否清晰、接口契约是否稳定、错误状态是否覆盖、测试是否能证明关键路径，以及是否引入超出当前目标的能力。"
      },
      {
        id: "project-review-section-roadmap",
        sortOrder: 3,
        title: "后续计划",
        content: "后续可以扩展为真实审查辅助分析，但第一版只作为只读技能说明展示，不执行审查任务。"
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
