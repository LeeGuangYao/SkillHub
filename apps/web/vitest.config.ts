import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react"
  },
  server: {
    host: "127.0.0.1"
  },
  test: {
    environment: "jsdom",
    exclude: ["tests/**", "node_modules/**", "dist/**", ".next/**"],
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    environmentOptions: {
      jsdom: {
        url: "http://127.0.0.1/"
      }
    }
  }
});
