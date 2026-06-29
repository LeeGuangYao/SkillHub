import { Module } from "@nestjs/common";

import { CategoriesModule } from "./categories/categories.module";
import { DevModule } from "./dev/dev.module";
import { SkillsModule } from "./skills/skills.module";

@Module({
  imports: [SkillsModule, CategoriesModule, DevModule]
})
export class AppModule {}
