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

const DEFAULT_API_BASE_URL = "http://127.0.0.1:3001/api";

export function getWorkspaceDashboardInfo(): Promise<WorkspaceDashboardInfoDto> {
  return requestJson("/mcp/workspace-dashboard/info");
}

export function listRepos(
  params: ListReposRequestDto
): Promise<ListReposResponseDto> {
  return postJson("/mcp/workspace-dashboard/list-repos", params);
}

export function getRepoStatus(
  params: GetRepoStatusRequestDto
): Promise<RepoStatusResponseDto> {
  return postJson("/mcp/workspace-dashboard/repo-status", params);
}

export function getChangedFiles(
  params: GetChangedFilesRequestDto
): Promise<GetChangedFilesResponseDto> {
  return postJson("/mcp/workspace-dashboard/changed-files", params);
}

export function getWorkspaceSummary(
  params: GetWorkspaceSummaryRequestDto
): Promise<GetWorkspaceSummaryResponseDto> {
  return postJson("/mcp/workspace-dashboard/summary", params);
}

export function getWorkspaceActivity(
  params: GetWorkspaceActivityRequestDto
): Promise<GetWorkspaceActivityResponseDto> {
  return postJson("/mcp/workspace-dashboard/activity", params);
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {})
    },
    ...init
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(getErrorMessage(body));
  }

  return (await response.json()) as T;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson(path, {
    method: "POST",
    body: JSON.stringify(body)
  });
}

function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

function getErrorMessage(body: unknown): string {
  if (
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }

  return "MCP 调用失败";
}
