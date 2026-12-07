import { basename } from "node:path";

import type {
  ChangedFileDto,
  GetChangedFilesResponseDto,
  GetWorkspaceActivityResponseDto,
  GetWorkspaceSummaryResponseDto,
  ListReposResponseDto,
  RepoStatusResponseDto,
  WorkspaceRiskDto
} from "./types.js";

import {
  getRecentCommitEntries,
  getRepoChangedFiles,
  getRepoGitStatus
} from "./git-status.js";
import { readPackageMetadata } from "./package-metadata.js";
import { clampInteger, listWorkspaceRepos, resolveRepoPath } from "./workspace-scan.js";

const DEFAULT_MAX_DEPTH = 2;
const DEFAULT_MAX_REPOS = 50;
const DEFAULT_MAX_FILES = 100;
const DEFAULT_DAYS = 7;

const KEYWORDS = [
  "train",
  "hotel",
  "flight",
  "order",
  "pay",
  "refund",
  "apply",
  "user",
  "api",
  "store",
  "component",
  "router",
  "i18n"
];

export async function listRepos(input: {
  workspaceRoot: string;
  maxDepth?: number | undefined;
}): Promise<ListReposResponseDto> {
  const { workspaceRoot, repos } = listWorkspaceRepos(
    input.workspaceRoot,
    input.maxDepth ?? DEFAULT_MAX_DEPTH
  );

  return {
    workspaceRoot,
    total: repos.length,
    repos
  };
}

export async function getRepoStatus(input: {
  repoPath: string;
}): Promise<RepoStatusResponseDto> {
  const repoPath = resolveRepoPath(input.repoPath);
  const status = await getRepoGitStatus(repoPath);

  return {
    name: status.name,
    path: status.path,
    branch: status.branch,
    upstream: status.upstream,
    ahead: status.ahead,
    behind: status.behind,
    dirty: status.dirty,
    changedFileCount: status.changedFileCount,
    stagedFileCount: status.stagedFileCount,
    unstagedFileCount: status.unstagedFileCount,
    untrackedFileCount: status.untrackedFileCount,
    lastCommit: status.lastCommit
  };
}

export async function getChangedFiles(input: {
  repoPath: string;
  maxFiles?: number | undefined;
}): Promise<GetChangedFilesResponseDto> {
  const repoPath = resolveRepoPath(input.repoPath);
  const changedFiles = await getRepoChangedFiles(repoPath);
  const maxFiles = clampInteger(input.maxFiles, DEFAULT_MAX_FILES, 1, 500);

  return {
    repo: basename(repoPath),
    path: repoPath,
    total: changedFiles.length,
    truncated: changedFiles.length > maxFiles,
    changedFiles: changedFiles.slice(0, maxFiles)
  };
}

export async function getWorkspaceSummary(input: {
  workspaceRoot: string;
  maxDepth?: number | undefined;
  maxRepos?: number | undefined;
}): Promise<GetWorkspaceSummaryResponseDto> {
  const maxRepos = clampInteger(input.maxRepos, DEFAULT_MAX_REPOS, 1, 200);
  const { workspaceRoot, repos } = listWorkspaceRepos(
    input.workspaceRoot,
    input.maxDepth ?? DEFAULT_MAX_DEPTH,
    maxRepos
  );
  const summaries = [];
  const risks: WorkspaceRiskDto[] = [];

  for (const repo of repos) {
    const status = await getRepoGitStatus(repo.path);
    const metadata = readPackageMetadata(repo.path);

    summaries.push({
      name: repo.name,
      path: repo.path,
      branch: status.branch,
      dirty: status.dirty,
      changedFileCount: status.changedFileCount,
      stagedFileCount: status.stagedFileCount,
      unstagedFileCount: status.unstagedFileCount,
      untrackedFileCount: status.untrackedFileCount,
      ahead: status.ahead,
      behind: status.behind,
      lastCommitTime: status.lastCommit?.time ?? null,
      packageManager: metadata.packageManager,
      frameworkHints: metadata.frameworkHints,
      mainScripts: metadata.mainScripts
    });
    risks.push(
      ...detectRisks({
        repo: repo.name,
        dirty: status.dirty,
        ahead: status.ahead,
        behind: status.behind,
        upstream: status.upstream,
        changedFiles: status.changedFiles
      })
    );
  }

  const dirtyRepoCount = summaries.filter((repo) => repo.dirty).length;
  const riskRepoCount = new Set(
    risks
      .filter((risk) => risk.level === "warning" || risk.level === "high")
      .map((risk) => risk.repo)
  ).size;

  return {
    workspaceRoot,
    repoCount: summaries.length,
    dirtyRepoCount,
    cleanRepoCount: summaries.length - dirtyRepoCount,
    riskRepoCount,
    repos: summaries,
    risks
  };
}

export async function getWorkspaceActivity(input: {
  workspaceRoot: string;
  days?: number | undefined;
  maxDepth?: number | undefined;
  maxRepos?: number | undefined;
}): Promise<GetWorkspaceActivityResponseDto> {
  const days = clampInteger(input.days, DEFAULT_DAYS, 1, 90);
  const maxRepos = clampInteger(input.maxRepos, DEFAULT_MAX_REPOS, 1, 200);
  const { workspaceRoot, repos } = listWorkspaceRepos(
    input.workspaceRoot,
    input.maxDepth ?? DEFAULT_MAX_DEPTH,
    maxRepos
  );
  const activeRepos = [];

  for (const repo of repos) {
    const [status, recentCommits] = await Promise.all([
      getRepoGitStatus(repo.path),
      getRecentCommitEntries(repo.path, days)
    ]);
    const recentCommitMessages = recentCommits.map((commit) => commit.message);

    if (recentCommits.length === 0 && status.changedFileCount === 0) {
      continue;
    }

    activeRepos.push({
      name: repo.name,
      path: repo.path,
      branch: status.branch,
      recentCommitCount: recentCommits.length,
      lastCommitTime: recentCommits[0]?.time ?? status.lastCommit?.time ?? null,
      lastCommitMessage: recentCommits[0]?.message ?? status.lastCommit?.message ?? null,
      changedFileCount: status.changedFileCount,
      recentCommitMessages,
      keywords: extractKeywords([
        ...status.changedFiles.map((file) => file.path),
        ...recentCommitMessages
      ])
    });
  }

  return {
    workspaceRoot,
    days,
    activeRepoCount: activeRepos.length,
    activeRepos
  };
}

export function detectRisks(input: {
  repo: string;
  dirty: boolean;
  ahead: number;
  behind: number;
  upstream: string | null;
  changedFiles: ChangedFileDto[];
}): WorkspaceRiskDto[] {
  const risks: WorkspaceRiskDto[] = [];

  if (input.dirty) {
    risks.push({
      repo: input.repo,
      level: "warning",
      type: "dirty",
      message: "仓库存在未提交改动。",
      suggestion: "下班前确认这些改动是否需要提交或保留。"
    });
  }

  if (input.ahead > 0) {
    risks.push({
      repo: input.repo,
      level: "info",
      type: "ahead",
      message: `本地分支领先上游 ${input.ahead} 个提交。`,
      suggestion: "确认是否需要在合适时机推送。"
    });
  }

  if (input.behind > 0) {
    risks.push({
      repo: input.repo,
      level: "warning",
      type: "behind",
      message: `本地分支落后上游 ${input.behind} 个提交。`,
      suggestion: "后续开发前先确认远程变更。"
    });
  }

  if (!input.upstream) {
    risks.push({
      repo: input.repo,
      level: "info",
      type: "no-upstream",
      message: "当前分支没有 upstream 信息。",
      suggestion: "需要同步远程状态时先确认分支追踪关系。"
    });
  }

  if (input.changedFiles.some((file) => isLockFile(file.path))) {
    risks.push({
      repo: input.repo,
      level: "warning",
      type: "lock-file-changed",
      message: "依赖锁文件发生变化。",
      suggestion: "确认是否是预期依赖变化，避免把无关锁文件变更带入提交。"
    });
  }

  if (input.changedFiles.some((file) => isEnvFile(file.path))) {
    risks.push({
      repo: input.repo,
      level: "high",
      type: "env-file-changed",
      message: "环境配置文件发生变化。",
      suggestion: "不要泄露密钥或本地环境配置，提交前重点检查。"
    });
  }

  return risks;
}

export function extractKeywords(texts: string[]): string[] {
  const joinedText = texts.join("\n").toLowerCase();
  return KEYWORDS.filter((keyword) => joinedText.includes(keyword));
}

function isLockFile(filePath: string): boolean {
  const name = basename(filePath);
  return name === "pnpm-lock.yaml" || name === "yarn.lock" || name === "package-lock.json";
}

function isEnvFile(filePath: string): boolean {
  const name = basename(filePath).toLowerCase();
  return name === ".env" || name.includes(".env") || name.includes("env");
}
