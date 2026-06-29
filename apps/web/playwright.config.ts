import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: {
    timeout: 8_000
  },
  use: {
    baseURL: "http://127.0.0.1:3175",
    trace: "on-first-retry"
  },
  webServer: [
    {
      command: "pnpm --filter api build && pnpm --filter api start",
      url: "http://127.0.0.1:3001/api/skills",
      reuseExistingServer: true,
      timeout: 120_000
    },
    {
      command: "pnpm --filter web dev",
      url: "http://127.0.0.1:3175/skills",
      reuseExistingServer: true,
      timeout: 120_000
    }
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
