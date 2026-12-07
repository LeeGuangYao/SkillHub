import { BadGatewayException } from "@nestjs/common";
import { describe, expect, it } from "vitest";

import {
  WorkspaceDashboardClientService,
  type McpCaller
} from "../src/mcp/workspace-dashboard-client.service";

describe("WorkspaceDashboardClientService", () => {
  it("calls MCP tools by name and parses JSON text responses", async () => {
    const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
    const caller: McpCaller = {
      async callTool(name, args) {
        calls.push({ name, args });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                workspaceRoot: "/tmp/workspace",
                total: 1,
                repos: []
              })
            }
          ]
        };
      },
      async close() {}
    };
    const service = new WorkspaceDashboardClientService(caller);

    await expect(
      service.listRepos({ workspaceRoot: "/tmp/workspace", maxDepth: 2 })
    ).resolves.toEqual({
      workspaceRoot: "/tmp/workspace",
      total: 1,
      repos: []
    });
    expect(calls).toEqual([
      {
        name: "list_repos",
        args: {
          workspaceRoot: "/tmp/workspace",
          maxDepth: 2
        }
      }
    ]);
  });

  it("turns MCP error responses into readable API errors", async () => {
    const caller: McpCaller = {
      async callTool() {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                error: true,
                message: "目录不是 Git 仓库",
                detail: "/tmp/not-a-repo"
              })
            }
          ]
        };
      },
      async close() {}
    };
    const service = new WorkspaceDashboardClientService(caller);

    await expect(service.getRepoStatus({ repoPath: "/tmp/not-a-repo" })).rejects.toThrow(
      BadGatewayException
    );
  });
});
