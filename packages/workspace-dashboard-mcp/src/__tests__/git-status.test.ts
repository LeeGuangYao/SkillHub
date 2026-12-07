import { describe, expect, it } from "vitest";

import {
  parseAheadBehind,
  parseChangedFiles,
  parseLastCommit
} from "../git-status.js";

describe("git status parsing", () => {
  it("parses staged, unstaged, deleted, renamed, and untracked files", () => {
    expect(
      parseChangedFiles([
        " M src/app.ts",
        "A  src/new.ts",
        " D src/old.ts",
        "R  src/from.ts -> src/to.ts",
        "?? .env.local"
      ])
    ).toEqual([
      {
        path: "src/app.ts",
        status: "modified",
        staged: false,
        unstaged: true,
        untracked: false
      },
      {
        path: "src/new.ts",
        status: "added",
        staged: true,
        unstaged: false,
        untracked: false
      },
      {
        path: "src/old.ts",
        status: "deleted",
        staged: false,
        unstaged: true,
        untracked: false
      },
      {
        path: "src/to.ts",
        status: "renamed",
        staged: true,
        unstaged: false,
        untracked: false
      },
      {
        path: ".env.local",
        status: "untracked",
        staged: false,
        unstaged: false,
        untracked: true
      }
    ]);
  });

  it("parses branch upstream and ahead behind counts", () => {
    expect(parseAheadBehind("## main...origin/main [ahead 2, behind 3]")).toEqual({
      branch: "main",
      upstream: "origin/main",
      ahead: 2,
      behind: 3
    });
  });

  it("parses detached branch status without upstream", () => {
    expect(parseAheadBehind("## HEAD (no branch)")).toEqual({
      branch: null,
      upstream: null,
      ahead: 0,
      behind: 0
    });
  });

  it("parses last commit fields separated by tabs", () => {
    expect(
      parseLastCommit("a1b2c3d\tAda Lovelace\t2026-07-03 10:30:00 +0800\tAdd dashboard")
    ).toEqual({
      hash: "a1b2c3d",
      author: "Ada Lovelace",
      time: "2026-07-03 10:30:00 +0800",
      message: "Add dashboard"
    });
  });
});
