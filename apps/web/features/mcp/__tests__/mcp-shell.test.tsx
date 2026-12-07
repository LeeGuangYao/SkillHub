import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { McpShell } from "../components/mcp-shell";

describe("McpShell", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockFetch();
  });

  it("documents direct Codex usage and backend forwarding usage", async () => {
    render(<McpShell />);

    expect(await screen.findByText("gy-workspace-dashboard-mcp")).toBeInTheDocument();
    expect(screen.getByText("SkillHub 后端转发")).toBeInTheDocument();
    expect(screen.getByText("Codex 直接调用")).toBeInTheDocument();
    expect(screen.getByText("只读执行")).toBeInTheDocument();
  });

  it("executes workspace summary through the backend gateway", async () => {
    const fetchMock = vi.mocked(global.fetch);

    render(<McpShell />);

    fireEvent.click(await screen.findByRole("button", { name: "执行工作区总览" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/mcp/workspace-dashboard/summary"),
        expect.objectContaining({
          method: "POST"
        })
      );
    });
    expect(await screen.findByText(/"repoCount": 1/)).toBeInTheDocument();
  });
});

function mockFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input.toString());

      if (url.pathname.endsWith("/mcp/workspace-dashboard/info")) {
        return jsonResponse({
          name: "gy-workspace-dashboard-mcp",
          description: "只读扫描本地多 Git 仓库工作区。",
          tools: [
            "list_repos",
            "get_repo_status",
            "get_changed_files",
            "get_workspace_summary",
            "get_workspace_activity"
          ],
          directCodexUsage:
            '[mcp_servers.workspace-dashboard]\ncommand = "node"\nargs = ["/absolute/path/to/workspace-dashboard-mcp/dist/index.js"]',
          skillHubUsage: "SkillHub 前端通过后端 API 转发，由后端作为 MCP Client 调用本地 MCP Server。",
          readOnly: true
        });
      }

      if (url.pathname.endsWith("/mcp/workspace-dashboard/summary")) {
        expect(init?.body).toBe(
          JSON.stringify({
            workspaceRoot: "/Users/liguangyao/Desktop/homsom",
            maxDepth: 2,
            maxRepos: 50
          })
        );

        return jsonResponse({
          workspaceRoot: "/Users/liguangyao/Desktop/homsom",
          repoCount: 1,
          dirtyRepoCount: 1,
          cleanRepoCount: 0,
          riskRepoCount: 1,
          repos: [],
          risks: []
        });
      }

      return jsonResponse({ message: "not found" }, false);
    })
  );
}

function jsonResponse(data: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => data
  } as Response;
}
