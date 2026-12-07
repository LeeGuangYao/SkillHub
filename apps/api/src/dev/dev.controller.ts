import { Controller, Delete, ForbiddenException, Inject, Post } from "@nestjs/common";

import { SeedStoreService } from "../seed/seed-store.service";

@Controller("dev")
export class DevController {
  constructor(
    @Inject(SeedStoreService)
    private readonly seedStore: SeedStoreService
  ) {}

  @Post("seed")
  seed() {
    ensureDevelopment();

    return {
      ok: true,
      result: this.seedStore.seed()
    };
  }

  @Delete("seed")
  clearSeed() {
    ensureDevelopment();

    return {
      ok: true,
      result: this.seedStore.clearSeed()
    };
  }
}

function ensureDevelopment(): void {
  if (process.env.NODE_ENV === "production") {
    throw new ForbiddenException("开发接口仅在开发环境可用");
  }
}
