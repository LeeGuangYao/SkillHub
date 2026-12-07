import { Controller, Get, Inject, Param, Query } from "@nestjs/common";

import { SkillSearchQuery, SkillsService } from "./skills.service";

@Controller("skills")
export class SkillsController {
  constructor(
    @Inject(SkillsService)
    private readonly skillsService: SkillsService
  ) {}

  @Get()
  findAll(
    @Query("keyword") keyword?: string,
    @Query("category") category?: string
  ) {
    const query: SkillSearchQuery = {};

    if (keyword) {
      query.keyword = keyword;
    }

    if (category) {
      query.category = category;
    }

    return this.skillsService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.skillsService.findOne(id);
  }
}
