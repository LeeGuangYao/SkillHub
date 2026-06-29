import { Module } from "@nestjs/common";

import { SeedModule } from "../seed/seed.module";
import { DevController } from "./dev.controller";

@Module({
  imports: [SeedModule],
  controllers: [DevController]
})
export class DevModule {}
