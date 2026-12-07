import {
  BadGatewayException,
  Inject,
  Injectable,
  OnModuleDestroy,
  Optional
} from "@nestjs/common";
import type {
  GetChangedFilesRequestDto,
  GetChangedFilesResponseDto,
  GetRepoStatusRequestDto,
  GetWorkspaceActivityRequestDto,
  GetWorkspaceActivityResponseDto,
  GetWorkspaceSummaryRequestDto,
  GetWorkspaceSummaryResponseDto,
  ListReposRequestDto,
  ListReposResponseDto,
  RepoStatusResponseDto,
  WorkspaceDashboardInfoDto
} from "@skillhub/shared";
import { resolve } from "node:path";

const WORKSPACE_DASHBOARD_TOOL_NAMES = [
  "list_repos",
  "get_repo_status",
  "get_changed_files",
  "get_workspace_summary",
  "get_workspace_activity"
] as const;

export const WORKSPACE_DASHBOARD_MCP_CALLER = Symbol("WORKSPACE_DASHBOARD_MCP_CALLER");

export interface McpCaller {
  callTool(name: string, args: object): Promise<McpToolResult>;
  close(): Promise<void>;
}

export interface McpToolResult {
  isError?: boolean;
  content?: Array<{
    type: string;
    text?: string;
  }>;
}

@Injectable()
export class WorkspaceDashboardClientService implements OnModuleDestroy {
  private readonly caller: McpCaller;

  constructor(
    @Optional()
    @Inject(WORKSPACE_DASHBOARD_MCP_CALLER)
    caller?: McpCaller
  ) {
    this.caller = caller ?? new StdioWorkspaceDashboardCaller();
  }

  getInfo(): WorkspaceDashboardInfoDto {
    return {
      name: "gy-workspace-dashboard-mcp",
      description: "只读扫描本地多 Git 仓库工作区，汇总分支、改动、风险和最近活动。",
      tools: [...WORKSPACE_DASHBOARD_TOOL_NAMES],
      directCodexUsage:
        '[mcp_servers.workspace-dashboard]\ncommand = "node"\nargs = ["/absolute/path/to/workspace-dashboard-mcp/dist/index.js"]',
      skillHubUsage: "SkillHub 前端通过后端 API 转发，由后端作为 MCP Client 调用本地 MCP Server。",
      readOnly: true
    };
  }

  listRepos(input: ListReposRequestDto): Promise<ListReposResponseDto> {
    return this.callJsonTool("list_repos", input);
  }

  getRepoStatus(input: GetRepoStatusRequestDto): Promise<RepoStatusResponseDto> {
    return this.callJsonTool("get_repo_status", input);
  }

  getChangedFiles(
    input: GetChangedFilesRequestDto
  ): Promise<GetChangedFilesResponseDto> {
    return this.callJsonTool("get_changed_files", input);
  }

  getWorkspaceSummary(
    input: GetWorkspaceSummaryRequestDto
  ): Promise<GetWorkspaceSummaryResponseDto> {
    return this.callJsonTool("get_workspace_summary", input);
  }

  getWorkspaceActivity(
    input: GetWorkspaceActivityRequestDto
  ): Promise<GetWorkspaceActivityResponseDto> {
    return this.callJsonTool("get_workspace_activity", input);
  }

  async onModuleDestroy(): Promise<void> {
    await this.caller.close();
  }

  private async callJsonTool<T>(
    toolName: string,
    args: object
  ): Promise<T> {
    const result = await this.caller.callTool(toolName, args);
    const text = result.content?.find((item) => item.type === "text")?.text;

    if (!text) {
      throw new BadGatewayException("MCP 返回内容为空");
    }

    const parsed = parseJson(text);

    if (result.isError) {
      throw new BadGatewayException({
        message: getReadableErrorMessage(parsed),
        detail: parsed
      });
    }

    return parsed as T;
  }
}

class StdioWorkspaceDashboardCaller implements McpCaller {
  private client: WorkspaceDashboardMcpClient | null = null;
  private connecting: Promise<WorkspaceDashboardMcpClient> | null = null;

  async callTool(name: string, args: object): Promise<McpToolResult> {
    const client = await this.getClient();

    return (await client.callTool({
      name,
      arguments: args
    })) as McpToolResult;
  }

  async close(): Promise<void> {
    await this.client?.close();
    this.client = null;
    this.connecting = null;
  }

  private async getClient(): Promise<WorkspaceDashboardMcpClient> {
    if (this.client) {
      return this.client;
    }

    this.connecting ??= this.connect();
    this.client = await this.connecting;
    return this.client;
  }

  private async connect(): Promise<WorkspaceDashboardMcpClient> {
    const [{ Client }, { StdioClientTransport }] = await Promise.all([
      import("@modelcontextprotocol/sdk/client/index.js"),
      import("@modelcontextprotocol/sdk/client/stdio.js")
    ]);
    const serverPath =
      process.env.WORKSPACE_DASHBOARD_MCP_SERVER_PATH ??
      resolve(__dirname, "../../../../packages/workspace-dashboard-mcp/dist/index.js");
    const client = new Client({
      name: "skillhub-api",
      version: "0.1.0"
    });
    const transport = new StdioClientTransport({
      command: "node",
      args: [serverPath],
      stderr: "pipe"
    });

    await client.connect(transport);
    return {
      callTool(params) {
        return client.callTool({
          name: params.name,
          arguments: toMcpArguments(params.arguments)
        });
      },
      close() {
        return client.close();
      }
    };
  }
}

interface WorkspaceDashboardMcpClient {
  callTool(params: { name: string; arguments: object }): Promise<unknown>;
  close(): Promise<void>;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new BadGatewayException("MCP 返回内容不是有效 JSON");
  }
}

function toMcpArguments(args: object): Record<string, unknown> {
  return { ...(args as Record<string, unknown>) };
}

function getReadableErrorMessage(value: unknown): string {
  if (
    value &&
    typeof value === "object" &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }

  return "MCP 调用失败";
}
