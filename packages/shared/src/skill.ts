export type SkillStatus = "draft" | "ready" | "archived";

export type SkillSource = "seed" | "manual";

export interface SkillCategoryDto {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface SkillWorkflowStepDto {
  id: string;
  sortOrder: number;
  title: string;
  description: string;
}

export interface SkillSectionDto {
  id: string;
  sortOrder: number;
  title: string;
  content: string;
}

export interface SkillListItemDto {
  id: string;
  name: string;
  slug: string;
  summary: string;
  category: SkillCategoryDto;
  status: SkillStatus;
  version: string;
  source: SkillSource;
  updatedAt: string;
}

export interface SkillDetailDto extends SkillListItemDto {
  usageScenarios: string[];
  outputSummary: string[];
  notes: string[];
  workflowSteps: SkillWorkflowStepDto[];
  sections: SkillSectionDto[];
}
