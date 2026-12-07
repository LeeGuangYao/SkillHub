import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  ListResponse,
  SkillDetailDto,
  SkillListItemDto
} from "@skillhub/shared";

import { SeedStoreService } from "../seed/seed-store.service";

export interface SkillSearchQuery {
  keyword?: string;
  category?: string;
}

@Injectable()
export class SkillsService {
  constructor(
    @Inject(SeedStoreService)
    private readonly seedStore: SeedStoreService
  ) {}

  findAll(query: SkillSearchQuery): ListResponse<SkillListItemDto> {
    const keyword = normalize(query.keyword);
    const category = normalize(query.category);

    const items = this.seedStore
      .listSkills()
      .filter((skill) => {
        if (!category) {
          return true;
        }

        return skill.category.slug.toLowerCase() === category;
      })
      .filter((skill) => {
        if (!keyword) {
          return true;
        }

        return [
          skill.name,
          skill.slug,
          skill.summary,
          skill.category.name,
          skill.category.slug
        ].some((value) => value.toLowerCase().includes(keyword));
      })
      .map(toListItem);

    return { items };
  }

  findOne(idOrSlug: string): SkillDetailDto {
    const skill = this.seedStore.findSkill(idOrSlug);

    if (!skill) {
      throw new NotFoundException("技能不存在");
    }

    return skill;
  }
}

function normalize(value: string | undefined): string {
  return value?.trim().toLowerCase() ?? "";
}

function toListItem(skill: SkillDetailDto): SkillListItemDto {
  const {
    usageScenarios: _usageScenarios,
    outputSummary: _outputSummary,
    notes: _notes,
    workflowSteps: _workflowSteps,
    sections: _sections,
    ...item
  } = skill;

  return item;
}
