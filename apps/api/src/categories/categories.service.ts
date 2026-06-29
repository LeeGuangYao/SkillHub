import { Injectable } from "@nestjs/common";
import type { ListResponse, SkillCategoryDto } from "@skillhub/shared";

import { SeedStoreService } from "../seed/seed-store.service";

@Injectable()
export class CategoriesService {
  constructor(private readonly seedStore: SeedStoreService) {}

  findAll(): ListResponse<SkillCategoryDto> {
    return {
      items: this.seedStore.listCategories()
    };
  }
}
