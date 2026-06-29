import { Injectable } from "@nestjs/common";
import type { SkillCategoryDto, SkillDetailDto } from "@skillhub/shared";

import { seedCategories, seedSkills } from "./seed-data";

@Injectable()
export class SeedStoreService {
  private categories = new Map<string, SkillCategoryDto>();
  private skills = new Map<string, SkillDetailDto>();

  constructor() {
    this.seed();
  }

  seed(): { categories: number; skills: number } {
    this.categories = new Map(
      clone(seedCategories).map((category) => [category.slug, category])
    );
    this.skills = new Map(clone(seedSkills).map((skill) => [skill.slug, skill]));

    return {
      categories: this.categories.size,
      skills: this.skills.size
    };
  }

  clearSeed(): { categories: number; skills: number } {
    const categories = this.categories.size;
    const skills = this.skills.size;

    this.categories.clear();
    this.skills.clear();

    return { categories, skills };
  }

  listCategories(): SkillCategoryDto[] {
    return Array.from(this.categories.values())
      .map(cloneOne)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  listSkills(): SkillDetailDto[] {
    return Array.from(this.skills.values())
      .map(cloneOne)
      .sort((a, b) => a.category.sortOrder - b.category.sortOrder);
  }

  findSkill(idOrSlug: string): SkillDetailDto | undefined {
    const directMatch = this.skills.get(idOrSlug);
    const skill =
      directMatch ??
      Array.from(this.skills.values()).find((item) => item.id === idOrSlug);

    return skill ? cloneOne(skill) : undefined;
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function cloneOne<T>(value: T): T {
  return clone(value);
}
