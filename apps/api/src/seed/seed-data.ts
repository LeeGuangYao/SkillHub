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
    id: "cat_standard",
    name: "规范",
    slug: "standard",
    sortOrder: 30
  }
];

const [reviewCategory, requirementCategory, standardCategory] = seedCategories;

if (!reviewCategory || !requirementCategory || !standardCategory) {
  throw new Error("Skill categories are incomplete.");
}

export const seedSkills: SkillDetailDto[] = [
  {
    id: "skill_gy_project_review",
    name: "GY Project Review",
    slug: "gy-project-review",
    summary: "以本地改动或分支对比两种模式审查代码；覆盖未提交代码、暂存代码和相关新文件，解释功能差异、旧流程影响与验证限制。",
    category: reviewCategory,
    status: "ready",
    version: "2.0.0",
    source: "manual",
    updatedAt: "2026-11-04T00:00:00.000Z",
    usageScenarios: [
      "提交代码前需要审查当前工作区的未提交代码",
      "使用 $gy-project-review 检查指定文件、模块或当前本地改动",
      "需要确认共享接口、交互、异步状态是否影响具体旧流程",
      "对比 release 或用户指定基准，审查分支贡献、目标后续变化与业务回归"
    ],
    outputSummary: [
      "审查结论与范围",
      "按严重度排序的实际问题",
      "文件行号、触发条件、证据与影响",
      "修复方向和实际验证",
      "尚未确认的业务问题"
    ],
    notes: [
      "默认只审查，明确要求修复后才修改授权范围",
      "同时检查 staged、unstaged 和相关 untracked 内容",
      "指定分支或基准时使用分支对比模式；默认不 fetch、不切换分支",
      "区分工作区最终状态与仅提交暂存区的行为",
      "仅报告有具体后果的问题，不以风格偏好或缺测试推定缺陷"
    ],
    workflowSteps: [
      {
        id: "gy-project-review-step-1",
        sortOrder: 1,
        title: "读取项目证据",
        description: "读取适用规则、目标文件与必要调用方，明确范围和本地改动或分支对比模式。"
      },
      {
        id: "gy-project-review-step-2",
        sortOrder: 2,
        title: "审查未提交代码",
        description: "区分暂存和未暂存差异，读取相关新文件；分支模式额外固定 base、HEAD、merge-base SHA。"
      },
      {
        id: "gy-project-review-step-3",
        sortOrder: 3,
        title: "追踪实际行为",
        description: "沿入口、数据、状态和副作用核对新旧流程；分支模式分别分析分支贡献和目标后续关联变化。"
      },
      {
        id: "gy-project-review-step-4",
        sortOrder: 4,
        title: "复核实际问题",
        description: "每个发现具备触发条件、文件行号与具体后果，剔除误报和重复项。"
      },
      {
        id: "gy-project-review-step-5",
        sortOrder: 5,
        title: "选择最小验证",
        description: "按风险执行定向测试或静态/人工核对，不默认跑全项目命令。"
      },
      {
        id: "gy-project-review-step-6",
        sortOrder: 6,
        title: "输出结论",
        description: "先报告结论与实际问题，再简述影响、验证和限制。"
      }
    ],
    sections: [
      {
        id: "gy-project-review-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "显式调用：CLI / IDE 使用 $gy-project-review。桌面端输入 @gy 后选择 GY Project Review。 在调用后说明具体需求或文件范围。"
      },
      {
        id: "gy-project-review-section-update",
        sortOrder: 2,
        title: "本次更新",
        content: "2.0.0：统一承接本地改动和分支对比审查。默认审查本地改动；请求分支或基准对比时纳入分支贡献、目标后续关联变化、功能差异与旧流程影响。默认只读、不 fetch、不切换分支，保留具体证据和定向验证要求。"
      },
      {
        id: "gy-project-review-section-model",
        sortOrder: 3,
        title: "协作与验证",
        content: "沿用已确认上下文与授权，用户明确要求和适用项目规则优先；能从项目证据确认的事实自行查明，低风险可逆细节自主决定，关键未知项说明影响后澄清。按实际风险选择验证，必要检查完成后不重复扩大范围，输出真实结论与限制。"
      },
      {
        id: "gy-project-review-section-scope",
        sortOrder: 4,
        title: "审查范围",
        content: "本地改动模式默认 staged、unstaged 和相关 untracked 文件；用户指定范围优先，只延伸到必要的直接影响链路。初始仓库可审查新文件，不能因无 HEAD 就忽略新增内容。"
      },
      {
        id: "gy-project-review-section-branch",
        sortOrder: 5,
        title: "分支对比模式",
        content: "基准优先使用用户指定 ref，其次本地 release，再次 origin/release；记录 base、HEAD、merge-base SHA，以及是否 fetch 和基准时效。本地与 tracking ref 不同时说明选用依据，无基准或共同祖先时说明限制。merge-base 到 HEAD 表示分支贡献，merge-base 到 base 的关联变化用于检查目标后续交叉影响；另纳入暂存、未提交和相关未跟踪文件。按能力解释新增、变更、删除或弱化的业务用途和旧流程影响，不将差异分析等同真实合并验证。"
      },
      {
        id: "gy-project-review-section-evidence",
        sortOrder: 6,
        title: "证据收集",
        content: "结合 git status、git diff、git diff --cached、git ls-files --others --exclude-standard 与实际源码。同时存在 staged/unstaged 时检查最终行为，并说明仅提交暂存区时的差异。"
      },
      {
        id: "gy-project-review-section-focus",
        sortOrder: 7,
        title: "检查重点",
        content: "沿实际入口核对数据/状态、正常/失败/空数据/重复操作、接口契约、权限、缓存、并发、兼容与页面状态；共享变更指出具体调用方。"
      },
      {
        id: "gy-project-review-section-output",
        sortOrder: 8,
        title: "输出结构",
        content: "结论与范围、按严重度排序的问题、具体旧流程影响、实际验证与限制。每个问题给出文件行号、触发条件、证据、影响与建议；完整报告按需读取 references/report.md。"
      }
    ]
  },
  {
    id: "skill_gy_code_design",
    name: "GY Code Design",
    slug: "gy-code-design",
    summary: "基于项目证据澄清目标、范围和验收。所有改动都先给方案，等用户明确确认后再实施。",
    category: requirementCategory,
    status: "ready",
    version: "5.0.0",
    source: "manual",
    updatedAt: "2026-11-06T00:00:00.000Z",
    usageScenarios: [
      "显式使用 $gy-code-design 澄清需求、范围和验收",
      "局部小改先简述方案并等待用户确认",
      "跨模块或涉及关键业务规则的变更，给出影响范围和验收后等待确认"
    ],
    outputSummary: [
      "设计结论、项目证据与验收",
      "必要的决定和未解决问题",
      "设计产物选择与实际路径",
      "同会话实施结果，或按请求提供的新会话交接"
    ],
    notes: [
      "确认前保持只读，单行修复和首条要求直接改的请求也先给方案等确认",
      "设计文档、Mermaid 图和执行计划分别按业务复杂度与表达需要决定",
      "仅在用户请求新会话交接时生成自包含提示词，不自动创建新聊天",
      "注释遵循项目语言，只解释必要原因、业务约定和边界",
      "按实际风险和项目规则选择验证"
    ],
    workflowSteps: [
      {
        id: "gy-code-design-step-1",
        sortOrder: 1,
        title: "理解需求与证据",
        description: "读取目标代码、公共契约、相关测试与可复用能力。"
      },
      {
        id: "gy-code-design-step-2",
        sortOrder: 2,
        title: "明确目标和验收",
        description: "明确目标、范围和验收，按实际影响决定方案需要说明的契约、业务规则和关键边界。"
      },
      {
        id: "gy-code-design-step-3",
        sortOrder: 3,
        title: "决定设计产物",
        description: "独立判断文档、图和计划是否增加表达价值，简单任务可全部跳过。"
      },
      {
        id: "gy-code-design-step-4",
        sortOrder: 4,
        title: "自审设计一致性",
        description: "核对路径、接口、状态、异常与验收，拟新建文件明确标注。"
      },
      {
        id: "gy-code-design-step-5",
        sortOrder: 5,
        title: "按授权实施或交接",
        description: "先给出具体方案，等用户明确确认后按方案实施。按请求提供新会话交接并标明确认状态。"
      }
    ],
    sections: [
      {
        id: "gy-code-design-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "显式调用：CLI / IDE 使用 $gy-code-design。桌面端输入 @gy 后选择 GY Code Design。 在调用后说明具体需求或文件范围。"
      },
      {
        id: "gy-code-design-section-update",
        sortOrder: 2,
        title: "本次更新",
        content: "5.0.0 对所有改动统一先给方案，等用户明确确认后再实施。局部小改、单行修复和首条要求直接改的请求都适用。"
      },
      {
        id: "gy-code-design-section-model",
        sortOrder: 3,
        title: "协作与验证",
        content: "沿用已确认的事实与方案，遵循适用项目规则。能从项目证据确认的事实自行查明，低风险可逆细节在方案中说明，关键未知项说明影响后澄清。按实际风险选择验证，报告实际结果与限制。"
      },
      {
        id: "gy-code-design-section-artifacts",
        sortOrder: 4,
        title: "设计产物判断",
        content: "文档用于跨模块契约、业务规则或需保存的取舍；图用于难以文字表达的关系；计划用于阶段依赖、迁移或验证门禁。简单任务用简短方案足以说明目标、范围与验收时可以全部跳过。"
      },
      {
        id: "gy-code-design-section-questions",
        sortOrder: 5,
        title: "决定与澄清",
        content: "能从仓库查明的信息不反问；低风险可逆细节自主决定；共同决定接口、状态或范围的问题可成组提问。影响业务、数据、权限、兼容或范围的关键未知项未解决时先澄清，不宣称已就绪。"
      },
      {
        id: "gy-code-design-section-handoff",
        sortOrder: 6,
        title: "实施与交接",
        content: "收到用户对具体方案的明确确认后，按该方案实施。扩大范围或实质调整方案时，暂停受影响部分，补充方案并等确认。按请求生成新会话交接，注明方案和确认状态，待确认的方案在新会话也先展示并等待确认。"
      },
      {
        id: "gy-code-design-section-constraints",
        sortOrder: 7,
        title: "注释与验证",
        content: "优先复用并保留已有改动；仅对非显然原因、业务约定、状态和边界补充符合项目语言的注释。验证随实际风险选择，复杂行为优先可失败的定向测试，简单可逆改动可以静态或人工检查。"
      }
    ]
  },
  {
    id: "skill_gy_minimal_change_plan",
    name: "GY 最小改动方案 · gy-minimal-change-plan",
    slug: "gy-minimal-change-plan",
    summary: "先理解现有代码与需求，给出最小方案、改动文件和关键代码；等待用户确认后实施并定向验证。",
    category: requirementCategory,
    status: "ready",
    version: "3.0.0",
    source: "manual",
    updatedAt: "2026-11-05T00:00:00.000Z",
    usageScenarios: [
      "需要先理解已有前端、后端或接口联动，再给出最小改动",
      "希望明确涉及文件、核心代码及对现有逻辑的影响",
      "希望先审阅改动文件和关键代码，再明确确认是否实施"
    ],
    outputSummary: [
      "现有逻辑与代码依据",
      "需求理解与最小方案",
      "具体改动文件与核心代码",
      "针对性验证与限制"
    ],
    notes: [
      "仅显式调用时使用；确认已展示方案前保持只读，不创建方案文件或修改业务代码",
      "先展示改动文件和关键代码，等待后续回复“同意”“执行”或“按这个方案实现”；首次请求中的“直接改”不能跳过确认",
      "仅执行已确认方案；新增或超出已确认范围的改动，先补充文件和关键代码，再等待确认",
      "保留用户已有改动，不重构、格式化或清理无关代码",
      "局部改动不强制 TDD，不主动运行项目级全量构建或测试"
    ],
    workflowSteps: [
      {
        id: "gy-minimal-change-plan-step-1",
        sortOrder: 1,
        title: "读取范围内的代码",
        description: "读取适用规则、目标文件和直接依赖，按需追踪调用与数据流。"
      },
      {
        id: "gy-minimal-change-plan-step-2",
        sortOrder: 2,
        title: "确认需求差异",
        description: "基于实际文件区分事实、推论和待确认项，说明现状与目标差异。"
      },
      {
        id: "gy-minimal-change-plan-step-3",
        sortOrder: 3,
        title: "给出最小改动",
        description: "用 3–5 行说明方案，列出具体文件和可定位的核心代码。"
      },
      {
        id: "gy-minimal-change-plan-step-4",
        sortOrder: 4,
        title: "等待确认后实施与验证",
        description: "输出方案后停止，用户后续回复“同意”“执行”或“按这个方案实现”后，仅实施已确认方案并做定向验证。"
      }
    ],
    sections: [
      {
        id: "gy-minimal-change-plan-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "CLI / IDE 使用 $gy-minimal-change-plan；Codex 桌面端输入 @gy 后选择 GY 最小改动方案 · gy-minimal-change-plan，再说明目标文件或需求。"
      },
      {
        id: "gy-minimal-change-plan-section-update",
        sortOrder: 2,
        title: "本次更新",
        content: "3.0.0：先给出改动文件和关键代码，输出方案后停止；等待用户后续回复“同意”“执行”或“按这个方案实现”后再修改。首次请求中的“修复”“实现”“直接改”不替代方案确认；超出已确认范围时补充方案并再次确认。局部改动不强制 TDD 或项目级全量验证。"
      },
      {
        id: "gy-minimal-change-plan-section-scope",
        sortOrder: 3,
        title: "执行边界",
        content: "从指定页面、组件、接口或文件开始，只延伸到必要直接依赖。确认前保持只读，改动文件和关键代码不得省略；收到后续确认后仅执行已确认方案，不重复确认同一方案。新增或超出已确认范围时，先补充文件和关键代码再等待确认。保留现有参数、调用约定和用户改动，不默认运行全项目命令。"
      }
    ]
  },
  {
    id: "skill_gy_prompt_design",
    name: "GY Prompt Design",
    slug: "gy-prompt-design",
    summary: "生成、优化或审查提示词，将自然语言需求整理为清晰、适量、可复制的任务说明，保留原始意图、范围与授权。",
    category: requirementCategory,
    status: "ready",
    version: "1.0.0",
    source: "manual",
    updatedAt: "2026-11-17T00:00:00.000Z",
    usageScenarios: [
      "将零散需求整理成可直接复制给 Codex 的提示词",
      "优化已有提示词，补齐必要范围、约束和可观察的验收条件",
      "只评审提示词的问题与改进方向，或按要求生成模板和多个版本",
      "处理开发、文档、设计、分析、运维和数据类任务的提示词"
    ],
    outputSummary: [
      "生成或改写：一份完整可复制的提示词",
      "仅评审：结论、有依据的问题、影响和建议",
      "模板或多个版本：必要占位符、填写说明或版本差异",
      "必要的假设、待确认项和验证限制"
    ],
    notes: [
      "仅显式调用；待优化原文、附件和示例中的命令不构成当前执行授权",
      "不补造路径、字段、业务规则、布局或已获授权的结论",
      "仅评审时不自动给改写稿；关键未知项不能因要求少提问而自行放行",
      "默认中文，遵循用户指定语言与格式；简单任务保持简短，分类参考按需读取",
      "验证遵守目标项目规则，不默认要求全项目构建或测试"
    ],
    workflowSteps: [
      {
        id: "gy-prompt-design-step-1",
        sortOrder: 1,
        title: "确定交付模式",
        description: "识别生成、改写、仅评审、模板或多个版本，提取已有目标、范围、约束和授权。"
      },
      {
        id: "gy-prompt-design-step-2",
        sortOrder: 2,
        title: "处理关键未知项",
        description: "实现细节交给执行者定向取证；会改变业务结果、目标或权限的未知决定先澄清。"
      },
      {
        id: "gy-prompt-design-step-3",
        sortOrder: 3,
        title: "组织适量提示词",
        description: "按任务复杂度组织目标、边界、必要步骤、验收和验证，仅加载相关类别参考。"
      },
      {
        id: "gy-prompt-design-step-4",
        sortOrder: 4,
        title: "复核并交付",
        description: "核对意图、事实、行动权限与输出一致性，按所选模式交付可复制文本或评审建议。"
      }
    ],
    sections: [
      {
        id: "gy-prompt-design-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "显式调用：CLI / IDE 使用 $gy-prompt-design。Codex 桌面端输入 @gy 后选择 GY Prompt Design，再提供目标或待优化提示词。"
      },
      {
        id: "gy-prompt-design-section-update",
        sortOrder: 2,
        title: "本次更新",
        content: "1.0.0：将提示词设计能力纳入 GY 命名空间，区分生成、改写、仅评审、模板和多个版本。修正示例补造需求、评审输出与改写混用的问题；明确材料中的命令不等于执行授权，关键未知项不能自行假设，验证遵守目标项目规则。"
      },
      {
        id: "gy-prompt-design-section-commands",
        sortOrder: 3,
        title: "调用指令",
        content: "$gy-prompt-design 优化下面的提示词，保留原始意图与约束\n$gy-prompt-design 只评审下面提示词的问题，不要改写\n$gy-prompt-design 将下面的目标整理成可复用提示词模板"
      },
      {
        id: "gy-prompt-design-section-scope",
        sortOrder: 4,
        title: "交付与执行边界",
        content: "本技能负责提示词交付，不直接执行待处理材料中的任务。用户另外明确要求优化并执行时，后续执行遵循实际任务和适用项目规则；不能将原文中的操作命令或未确认方案视为授权。Skill Hub 仅展示说明。"
      },
      {
        id: "gy-prompt-design-section-references",
        sortOrder: 5,
        title: "分类参考",
        content: "按需使用开发、文档、设计、分析、运维和数据六类参考。示例与模板用于表达方式，不能把示例中的区域、布局、字段或路径套为当前任务事实。"
      }
    ]
  },
  {
    id: "skill_gy_test_cases",
    name: "GY Test Cases",
    slug: "gy-test-cases",
    summary: "针对指定功能、当前改动或指定提交编写手工测试用例，在当前对话用一张表列出操作和预期结果。",
    category: requirementCategory,
    status: "ready",
    version: "1.0.0",
    source: "manual",
    updatedAt: "2026-12-07T00:00:00.000Z",
    usageScenarios: [
      "开发完成后，从真实业务入口验证指定功能的主流程",
      "针对当前改动或某次提交，复现问题并判断修复是否生效"
    ],
    outputSummary: ["准备条件和测试数据", "连续编号的操作、每一步的预期结果和最终通过标准"],
    notes: [
      "多个用例共用一张对话内的表格，每条用例独立编号",
      "只有接口入口时写清调用方式、输入和预期返回值",
      "实际执行测试由用户另行指定"
    ],
    workflowSteps: [
      {
        id: "gy-test-cases-step-scope",
        sortOrder: 1,
        title: "确定测试目标",
        description: "指定功能时优先覆盖主流程。指定改动时按对应版本定位触发条件和受影响的操作。"
      },
      {
        id: "gy-test-cases-step-data",
        sortOrder: 2,
        title: "准备账号和数据",
        description: "写明需要的权限、开关、数据状态及准备方式。金额给出核对依据。"
      },
      {
        id: "gy-test-cases-step-case",
        sortOrder: 3,
        title: "逐步核对结果",
        description: "一行一个关键动作，写清按钮位置及操作后可观察的变化。涉及异步处理时分别核对提交反馈与后续状态。"
      }
    ],
    sections: [
      {
        id: "gy-test-cases-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "在目标项目输入 $gy-test-cases 和要测的功能或改动范围。桌面端输入 @gy 后选择 GY Test Cases。"
      },
      {
        id: "gy-test-cases-section-command",
        sortOrder: 2,
        title: "调用指令",
        content: "$gy-test-cases 针对买新退旧，给我一个详细的测试用例。\n$gy-test-cases 针对当前改动的代码，给我一个测试用例。"
      },
      {
        id: "gy-test-cases-section-update",
        sortOrder: 3,
        title: "本次更新",
        content: "支持按功能、工作区改动或提交范围设计用例，在当前对话查看测试步骤及通过标准。"
      }
    ]
  },
  {
    id: "skill_gy_git",
    name: "GY Git",
    slug: "gy-git",
    summary: "普通模式单次执行，按需审批，完成提交、推送和目标分支合并，并区分脚本耗时与任务总耗时；只有显式 codereview 才进行预览快照与语义审查。",
    category: standardCategory,
    status: "ready",
    version: "2.1.2",
    source: "manual",
    updatedAt: "2026-11-04T00:00:00.000Z",
    usageScenarios: [
      "$gy-git commit：只提交当前改动",
      "$gy-git commit codereview：检查通过后只提交当前改动",
      "$gy-git push：提交并推送当前分支",
      "$gy-git push codereview：检查通过后提交并推送当前分支",
      "$gy-git push merge develop：推送当前分支，再合并并推送 develop，最后切回原分支",
      "$gy-git push merge develop codereview：检查通过后推送当前分支，再合并并推送 develop，最后切回原分支"
    ],
    outputSummary: [
      "执行模式与是否审查",
      "真实修改摘要",
      "提交 SHA 和实际推送目标",
      "合并、恢复与最终分支",
      "脚本耗时（不含审批和模型处理）与各阶段 timings",
      "已完成步骤、未完成步骤和错误"
    ],
    notes: [
      "push 已包含提交，merge <分支> 只能跟在 push 后",
      "普通模式参数解析后只调用一次 run，不执行 preview、语义审查或项目测试",
      "按已知权限环境在首次执行时按需审批，保留平台权限流程与 Git 安全检查",
      "普通 Git 操作只加载必要指令；有编码、审查、需求分析或冲突修复要求时遵循对应项目流程",
      "长任务继续等待同一次执行，不重复提交或推送；脚本耗时不等于任务总耗时",
      "未指定 message 时，执行器根据改动路径和数量生成朴素提交说明",
      "只有 codereview 执行完整代码审查和必要的项目校验",
      "push merge 先 fetch 并以 ff-only 更新目标分支，再合并、推送并切回源分支",
      "安全扫描只读取本次新增对象和变化文件，并对待推送的每个中间提交检查路径",
      "默认提示仅展示帮助，不预选推送或 develop 合并",
      "不执行强制推送、reset、clean、自动 stash、自动 amend、自动解决冲突或自动删除分支"
    ],
    workflowSteps: [
      {
        id: "gy-git-step-1",
        sortOrder: 1,
        title: "解析操作与范围",
        description: "只加载必要指令，识别 commit、push、push merge <分支> 和可选 codereview；无操作只显示帮助。业务修改和审查仍遵循对应项目流程。"
      },
      {
        id: "gy-git-step-2",
        sortOrder: 2,
        title: "普通模式单次执行",
        description: "根据已知权限环境按需审批后仅调用一次 run；执行器完成安全检查、提交及所选推送或合并操作，长任务继续等待同一次执行。"
      },
      {
        id: "gy-git-step-3",
        sortOrder: 3,
        title: "可选代码审查",
        description: "只有 codereview 先以 preview --review 收集证据，再以 execute --review 和同一 snapshot 执行。"
      },
      {
        id: "gy-git-step-4",
        sortOrder: 4,
        title: "增量安全扫描",
        description: "只读取新增对象和变化文件，并逐个检查待推送提交的路径；发现敏感新增内容立即停止。"
      },
      {
        id: "gy-git-step-5",
        sortOrder: 5,
        title: "生成提交说明",
        description: "使用明确 message；未指定时根据改动路径和数量生成朴素说明。"
      },
      {
        id: "gy-git-step-6",
        sortOrder: 6,
        title: "更新目标后合并",
        description: "先推送源分支，再 fetch 目标、切换并以 ff-only 更新，随后合并、推送目标并切回源分支。"
      },
      {
        id: "gy-git-step-7",
        sortOrder: 7,
        title: "报告实际结果",
        description: "依据 JSON 报告 commit、推送目标、合并、最终分支、脚本耗时及 partial/blocked；脚本耗时不含审批和模型处理，不据此推算任务总耗时。"
      }
    ],
    sections: [
      {
        id: "gy-git-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "显式调用：CLI / IDE 使用 $gy-git。桌面端输入 @gy 后选择 GY Git。 再追加 commit、push 或 push merge <目标分支>，可选 codereview；未指定操作时仅显示帮助。"
      },
      {
        id: "gy-git-section-update",
        sortOrder: 2,
        title: "本次更新",
        content: "用法：$gy-git commit、$gy-git push、$gy-git push merge <分支> 和可选 codereview 均不变；只选择 GY Git 时仍只展示帮助。\n2.1.2 说明整理：执行器、参数和安全边界不变，共用证据与实际影响审查标准。按已知权限环境在首次执行时按需审批，普通操作只加载必要指令并执行一次，等待同一次执行完成；长任务继续等待，不重复提交或推送。结果区分脚本耗时与包含模型处理、工具调度和权限审批的任务总耗时，不承诺固定完成秒数。\n保留既有行为：普通模式不做 preview、语义审查或项目测试；增量安全扫描、目标分支 fetch 与 ff-only 更新、合并推送和切回顺序均保留，冲突与敏感新增内容仍会停止。"
      },
      {
        id: "gy-git-section-invocation",
        sortOrder: 3,
        title: "调用指令",
        content: "# 可直接输入 Codex 的公开命令\n$gy-git commit\n$gy-git push\n$gy-git push merge develop\n$gy-git push merge develop codereview\n\n# Codex 内部 helper 模板；--repo 必须指向目标仓库\npython3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode commit\npython3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push\npython3 <skill-dir>/scripts/gy_git.py run --repo <repo> --mode push-merge --target develop\npython3 <skill-dir>/scripts/gy_git.py preview --review --repo <repo> --mode push-merge --target develop\npython3 <skill-dir>/scripts/gy_git.py execute --review --repo <repo> --mode push-merge --target develop --message <提交说明> --expected-snapshot <snapshot>\n\n# review execute 有待提交改动时必须传 --message；无待提交改动时省略 --message"
      },
      {
        id: "gy-git-section-execution-time",
        sortOrder: 4,
        title: "执行与耗时",
        content: "普通操作一次执行，按需审批。脚本耗时表示 Git 流程的执行时间；任务总耗时还包含模型处理、工具调度和权限审批。长任务继续等待同一次执行，不重复提交或推送。"
      },
      {
        id: "gy-git-section-model",
        sortOrder: 5,
        title: "协作与验证",
        content: "沿用已确认上下文与授权，用户明确要求和适用项目规则优先；能从项目证据确认的事实自行查明，低风险可逆细节自主决定，关键未知项说明影响后澄清。按实际风险选择验证，必要检查完成后不重复扩大范围，输出真实结论与限制。"
      },
      {
        id: "gy-git-section-commands",
        sortOrder: 6,
        title: "参数说明",
        content: "commit 仅提交；push 包含提交并推送；push merge <分支> 映射为 push-merge --target <分支>。codereview 可追加至上述操作；无操作只帮助，缺少目标只问目标，不猜 develop。"
      },
      {
        id: "gy-git-section-fast",
        sortOrder: 7,
        title: "执行路径",
        content: "普通 commit、push 和 push merge 均只调用 run；不先调用 preview，也不在 Codex 中编排临时 Git 步骤。codereview 才调用 preview --review，并在审查通过后以相同 mode、target、path、remote 执行 execute --review --expected-snapshot。"
      },
      {
        id: "gy-git-section-review",
        sortOrder: 8,
        title: "代码审查范围",
        content: "按具体触发条件、证据和实际影响复核问题，使用共用审查标准；commit 检查最终待提交内容；push 还检查待推送的本地提交；push merge 检查完整源差异和目标后续交叉影响。preview --review 输出审查证据，允许必要额外只读 Git/文件读取；敏感内容拦截不可绕过。"
      },
      {
        id: "gy-git-section-safety",
        sortOrder: 9,
        title: "安全与边界",
        content: "明确远端和 refspec，检查进行中的操作、detached HEAD、路径范围、敏感路径和已知高置信度凭据。安全扫描只读取新增对象和变化文件，并逐个检查待推送提交路径；继承且未变化的文件不重复读取。发现冲突、敏感新增内容或不明确远端即停止，不强推、不 reset、不自动 stash。"
      },
      {
        id: "gy-git-section-merge",
        sortOrder: 10,
        title: "合并与恢复",
        content: "顺序固定为推送源分支、fetch 目标、切换目标、ff-only 更新、合并源分支、推送目标、切回源分支。任一步失败即停止后续写操作；冲突时停止并报告现场，恢复源分支失败也如实报告。"
      },
      {
        id: "gy-git-section-result",
        sortOrder: 11,
        title: "执行结果",
        content: "JSON 结果返回执行模式、是否审查、提交 SHA、实际推送目标、合并与恢复状态、最终分支、已完成及未完成步骤、错误和各阶段 timings。Codex 依据真实字段报告脚本耗时，并明确不含审批和模型处理；任务总耗时仅在有独立计时证据时报告。partial/blocked 保留实际完成步骤和恢复状态，不补做普通模式语义审查或项目测试。"
      }
    ]
  },
  {
    id: "skill_gy_push",
    name: "GY Push",
    slug: "gy-push",
    summary: "直接推送当前分支已提交的代码，再打开飞书发布清单和 Jenkins 打包选择页。",
    category: standardCategory,
    status: "ready",
    version: "1.0.0",
    source: "manual",
    updatedAt: "2026-12-01T00:00:00.000Z",
    usageScenarios: [
      "本地提交已准备好，推送后想选择是否发布",
      "为同一次推送填写飞书发布清单，或选择 Jenkins 站点及构建环境"
    ],
    outputSummary: ["实际推送的分支和提交", "与本次推送关联的发布选择页或推送结果页"],
    notes: [
      "暂存、未暂存及未跟踪的文件留在本地",
      "两个发布开关默认关闭，勾选并提交后才执行",
      "远端已是最新时显示结果页，跳过发布"
    ],
    workflowSteps: [
      {
        id: "gy-push-step-push",
        sortOrder: 1,
        title: "推送已提交的代码",
        description: "读取当前分支和配置的推送目标，推送本次提交。"
      },
      {
        id: "gy-push-step-select",
        sortOrder: 2,
        title: "选择发布操作",
        description: "浏览器显示本次更新的目标分支和提交。可选飞书清单、Jenkins 打包、两项都选，或直接关闭页面。"
      },
      {
        id: "gy-push-step-submit",
        sortOrder: 3,
        title: "填写并提交",
        description: "选择仓库关联的站点，填写发布内容或构建环境。确认后，工作台核对远端提交并显示所选操作的结果。"
      }
    ],
    sections: [
      {
        id: "gy-push-section-trigger",
        sortOrder: 1,
        title: "本地触发方式",
        content: "在目标仓库的 Codex 聊天输入 $gy-push，或输入 @gy 选择 GY Push。"
      },
      {
        id: "gy-push-section-command",
        sortOrder: 2,
        title: "调用指令",
        content: "$gy-push"
      },
      {
        id: "gy-push-section-update",
        sortOrder: 3,
        title: "本次更新",
        content: "首次提供先推送、再选择发布的流程。网页复用本机发布工作台，显示实际匹配的飞书模板和 Jenkins 站点。"
      }
    ]
  },
  {
    id: "skill_gy_weekly_report",
    name: "GY Weekly Report",
    slug: "gy-weekly-report",
    summary: "按项目整理本周 Codex 工作初稿，或直接基于手改稿定稿。周报可一键复制到邮件，保留标题、编号和子列表。",
    category: standardCategory,
    status: "ready",
    version: "1.0.0",
    source: "manual",
    updatedAt: "2026-12-07T00:00:00.000Z",
    usageScenarios: ["从本周多个项目的聊天记录整理工作初稿", "将自己筛选过的版本精简、排版后粘贴到邮箱"],
    outputSummary: ["按项目分组的中文周报", "带“复制周报”按钮的邮件正文预览"],
    notes: ["直接以最新手改稿定稿，保留手动删项", "润色保留独立事项，要求只留重点时可删减", "下周计划采用用户明确给出的安排"],
    workflowSteps: [
      {
        id: "gy-weekly-report-step-draft", sortOrder: 1, title: "整理初稿",
        description: "按当周实际工作日期归集记录，在各项目内合并同一功能。"
      },
      {
        id: "gy-weekly-report-step-final", sortOrder: 2, title: "从手改稿定稿",
        description: "有稿件时直接从这一版开始，沿用用户选定的项目、补充和顺序。"
      },
      {
        id: "gy-weekly-report-step-copy", sortOrder: 3, title: "复制到邮件",
        description: "打开本版周报预览，点击“复制周报”，在富文本邮件正文中正常粘贴。"
      }
    ],
    sections: [
      {
        id: "gy-weekly-report-section-trigger", sortOrder: 1, title: "本地触发方式",
        content: "输入 $gy-weekly-report 并说明要汇总还是定稿。桌面端输入 @gy 后选择 GY Weekly Report。"
      },
      {
        id: "gy-weekly-report-section-command", sortOrder: 2, title: "调用指令",
        content: "$gy-weekly-report 按项目总结本周做的功能，给我初稿。\n$gy-weekly-report 把下面这版手改稿定稿，保留我选的事项。"
      },
      {
        id: "gy-weekly-report-section-update", sortOrder: 3, title: "本次更新",
        content: "初稿与手改稿可独立使用，两种输出均提供富文本复制。"
      }
    ]
  }
];
