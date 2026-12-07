export const WORKSPACE_DASHBOARD_TOOLS = [
  "list_repos",
  "get_repo_status",
  "get_changed_files",
  "get_workspace_summary",
  "get_workspace_activity"
] as const;

export type WorkspaceDashboardToolName = (typeof WORKSPACE_DASHBOARD_TOOLS)[number];

export interface ListReposRequestDto {
  workspaceRoot: string;
  maxDepth?: number;
}

export interface GetRepoStatusRequestDto {
  repoPath: string;
}

export interface GetChangedFilesRequestDto {
  repoPath: string;
  maxFiles?: number;
}

export interface GetWorkspaceSummaryRequestDto {
  workspaceRoot: string;
  maxDepth?: number;
  maxRepos?: number;
}

export interface GetWorkspaceActivityRequestDto {
  workspaceRoot: string;
  days?: number;
  maxDepth?: number;
  maxRepos?: number;
}

export interface WorkspaceRepoListItemDto {
  id: string;
  name: string;
  path: string;
  relativePath: string;
  isGitRepo: boolean;
}

export interface ListReposResponseDto {
  workspaceRoot: string;
  total: number;
  repos: WorkspaceRepoListItemDto[];
}

export interface WorkspaceLastCommitDto {
  hash: string;
  message: string;
  author: string;
  time: string;
}

export interface RepoStatusResponseDto {
  name: string;
  path: string;
  branch: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
  dirty: boolean;
  changedFileCount: number;
  stagedFileCount: number;
  unstagedFileCount: number;
  untrackedFileCount: number;
  lastCommit: WorkspaceLastCommitDto | null;
}

export interface ChangedFileDto {
  path: string;
  status: string;
  staged: boolean;
  unstaged: boolean;
  untracked: boolean;
}

export interface GetChangedFilesResponseDto {
  repo: string;
  path: string;
  total: number;
  truncated: boolean;
  changedFiles: ChangedFileDto[];
}

export type WorkspaceRiskLevel = "info" | "warning" | "high";

export interface WorkspaceRiskDto {
  repo: string;
  level: WorkspaceRiskLevel;
  type: string;
  message: string;
  suggestion: string;
}

export interface WorkspaceSummaryRepoDto {
  name: string;
  path: string;
  branch: string | null;
  dirty: boolean;
  changedFileCount: number;
  stagedFileCount: number;
  unstagedFileCount: number;
  untrackedFileCount: number;
  ahead: number;
  behind: number;
  lastCommitTime: string | null;
  packageManager: string | null;
  frameworkHints: string[];
  mainScripts: Record<string, string>;
}

export interface GetWorkspaceSummaryResponseDto {
  workspaceRoot: string;
  repoCount: number;
  dirtyRepoCount: number;
  cleanRepoCount: number;
  riskRepoCount: number;
  repos: WorkspaceSummaryRepoDto[];
  risks: WorkspaceRiskDto[];
}

export interface WorkspaceActivityRepoDto {
  name: string;
  path: string;
  branch: string | null;
  recentCommitCount: number;
  lastCommitTime: string | null;
  lastCommitMessage: string | null;
  changedFileCount: number;
  recentCommitMessages: string[];
  keywords: string[];
}

export interface GetWorkspaceActivityResponseDto {
  workspaceRoot: string;
  days: number;
  activeRepoCount: number;
  activeRepos: WorkspaceActivityRepoDto[];
}

export interface WorkspaceDashboardInfoDto {
  name: "gy-workspace-dashboard-mcp";
  description: string;
  tools: WorkspaceDashboardToolName[];
  directCodexUsage: string;
  skillHubUsage: string;
  readOnly: true;
}
