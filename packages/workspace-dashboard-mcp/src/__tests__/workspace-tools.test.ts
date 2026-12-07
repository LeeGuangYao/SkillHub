import { describe, expect, it } from "vitest";

import { detectRisks, extractKeywords } from "../workspace-tools.js";
import { detectPackageMetadata } from "../package-metadata.js";

describe("workspace dashboard derived metadata", () => {
  it("detects package manager, framework hints, and main scripts", () => {
    expect(
      detectPackageMetadata({
        files: new Set(["package.json", "pnpm-lock.yaml"]),
        packageJson: {
          scripts: {
            dev: "next dev",
            build: "next build",
            deploy: "vercel"
          },
          dependencies: {
            next: "15.0.0",
            react: "19.0.0"
          },
          devDependencies: {
            vite: "6.0.0"
          }
        }
      })
    ).toEqual({
      packageManager: "pnpm",
      frameworkHints: ["React", "Next.js", "Vite"],
      mainScripts: {
        dev: "next dev",
        build: "next build"
      }
    });
  });

  it("flags dirty, behind, lock-file, and env-file risks", () => {
    expect(
      detectRisks({
        repo: "client",
        dirty: true,
        ahead: 1,
        behind: 2,
        upstream: null,
        changedFiles: [
          {
            path: "pnpm-lock.yaml",
            status: "modified",
            staged: false,
            unstaged: true,
            untracked: false
          },
          {
            path: ".env.production",
            status: "modified",
            staged: false,
            unstaged: true,
            untracked: false
          }
        ]
      }).map((risk) => [risk.level, risk.type])
    ).toEqual([
      ["warning", "dirty"],
      ["info", "ahead"],
      ["warning", "behind"],
      ["info", "no-upstream"],
      ["warning", "lock-file-changed"],
      ["high", "env-file-changed"]
    ]);
  });

  it("extracts bounded keywords from paths and commit messages", () => {
    expect(
      extractKeywords([
        "src/views/hotel/order.ts",
        "fix refund api for train order",
        "components/UserCard.vue"
      ])
    ).toEqual(["train", "hotel", "order", "refund", "user", "api", "component"]);
  });
});
