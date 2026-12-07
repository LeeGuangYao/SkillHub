import "reflect-metadata";

import { SELF_DECLARED_DEPS_METADATA } from "@nestjs/common/constants";
import { describe, expect, it } from "vitest";

import { CategoriesController } from "../src/categories/categories.controller";
import { CategoriesService } from "../src/categories/categories.service";
import { DevController } from "../src/dev/dev.controller";
import { SeedStoreService } from "../src/seed/seed-store.service";
import { SkillsController } from "../src/skills/skills.controller";
import { SkillsService } from "../src/skills/skills.service";

describe("Nest explicit injection metadata", () => {
  it("keeps runtime dependencies available when the API runs through tsx", () => {
    expect(Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, SkillsController)).toEqual([
      { index: 0, param: SkillsService }
    ]);
    expect(Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, CategoriesController)).toEqual([
      { index: 0, param: CategoriesService }
    ]);
    expect(Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, DevController)).toEqual([
      { index: 0, param: SeedStoreService }
    ]);
    expect(Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, SkillsService)).toEqual([
      { index: 0, param: SeedStoreService }
    ]);
    expect(Reflect.getMetadata(SELF_DECLARED_DEPS_METADATA, CategoriesService)).toEqual([
      { index: 0, param: SeedStoreService }
    ]);
  });
});
