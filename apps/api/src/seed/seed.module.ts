import { Module } from "@nestjs/common";

import { SeedStoreService } from "./seed-store.service";

@Module({
  providers: [SeedStoreService],
  exports: [SeedStoreService]
})
export class SeedModule {}
