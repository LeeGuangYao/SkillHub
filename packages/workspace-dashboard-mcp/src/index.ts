#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import {
  getChangedFiles,
  getRepoStatus,
  getWorkspaceActivity,
  getWorkspaceSummary,
  listRepos
} from "./workspace-tools.js";

const server = new McpServer({
  name: "gy-workspace-dashboard-mcp",
  version: "0.1.0"
});

server.tool(
  "list_repos",
  {
    workspaceRoot: z.string(),
    maxDepth: z.number().int().min(0).max(8).optional()
  },
  async (input) => toMcpJsonResponse(await listRepos(input))
);

server.tool(
  "get_repo_status",
  {
    repoPath: z.string()
  },
  async (input) => toMcpJsonResponse(await getRepoStatus(input))
);

server.tool(
  "get_changed_files",
  {
    repoPath: z.string(),
    maxFiles: z.number().int().min(1).max(500).optional()
  },
  async (input) => toMcpJsonResponse(await getChangedFiles(input))
);

server.tool(
  "get_workspace_summary",
  {
    workspaceRoot: z.string(),
    maxDepth: z.number().int().min(0).max(8).optional(),
    maxRepos: z.number().int().min(1).max(200).optional()
  },
  async (input) => toMcpJsonResponse(await getWorkspaceSummary(input))
);

server.tool(
  "get_workspace_activity",
  {
    workspaceRoot: z.string(),
    days: z.number().int().min(1).max(90).optional(),
    maxDepth: z.number().int().min(0).max(8).optional(),
    maxRepos: z.number().int().min(1).max(200).optional()
  },
  async (input) => toMcpJsonResponse(await getWorkspaceActivity(input))
);

try {
  const transport = new StdioServerTransport();
  await server.connect(transport);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

function toMcpJsonResponse(result: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
}
