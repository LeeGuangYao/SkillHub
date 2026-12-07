import { describe, expect, it } from "vitest";

import { WORKSPACE_DASHBOARD_TOOLS } from "./workspace-dashboard";

describe("workspace dashboard shared constants", () => {
  it("lists the read-only MCP tools exposed by the dashboard", () => {
    expect(WORKSPACE_DASHBOARD_TOOLS).toEqual([
      "list_repos",
      "get_repo_status",
      "get_changed_files",
      "get_workspace_summary",
      "get_workspace_activity"
    ]);
  });
});
