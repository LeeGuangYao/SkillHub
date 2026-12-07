import { Module } from "@nestjs/common";

import { CategoriesModule } from "./categories/categories.module";
import { DevModule } from "./dev/dev.module";
import { McpModule } from "./mcp/mcp.module";
import { SkillsModule } from "./skills/skills.module";

@Module({
  imports: [SkillsModule, CategoriesModule, DevModule, McpModule]
})
export class AppModule {}
