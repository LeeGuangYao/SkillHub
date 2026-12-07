import { execFile } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { promisify } from "node:util";

import type { ChangedFileDto, WorkspaceLastCommitDto } from "./types.js";

const execFileAsync = promisify(execFile);
const GIT_TIMEOUT_MS = 10_000;

export interface AheadBehindStatus {
  branch: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
}

export interface RepoGitStatus {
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
  changedFiles: ChangedFileDto[];
}

export class WorkspaceDashboardError extends Error {
  constructor(
    message: string,
    public readonly detail?: string
  ) {
    super(message);
    this.name = "WorkspaceDashboardError";
  }
}

export function isGitRepo(repoPath: string): boolean {
  const gitPath = join(repoPath, ".git");

  if (!existsSync(gitPath)) {
    return false;
  }

  const stat = statSync(gitPath);
  return stat.isDirectory() || stat.isFile();
}

export async function getRepoGitStatus(repoPath: string): Promise<RepoGitStatus> {
  assertGitRepo(repoPath);

  const [statusShort, statusBranch, branchOutput, lastCommitOutput] = await Promise.all([
    runGit(repoPath, ["status", "--short"]),
    runGit(repoPath, ["status", "-sb"]),
    runGit(repoPath, ["branch", "--show-current"]).catch(() => ""),
    runGit(repoPath, ["log", "-1", "--pretty=format:%h%x09%an%x09%ai%x09%s"]).catch(() => "")
  ]);

  const changedFiles = parseChangedFiles(splitLines(statusShort));
  const branchStatus = parseAheadBehind(splitLines(statusBranch)[0] ?? "");
  const currentBranch = branchOutput.trim() || branchStatus.branch;

  return {
    name: basename(repoPath),
    path: repoPath,
    branch: currentBranch || null,
    upstream: branchStatus.upstream,
    ahead: branchStatus.ahead,
    behind: branchStatus.behind,
    dirty: changedFiles.length > 0,
    changedFileCount: changedFiles.length,
    stagedFileCount: changedFiles.filter((file) => file.staged).length,
    unstagedFileCount: changedFiles.filter((file) => file.unstaged).length,
    untrackedFileCount: changedFiles.filter((file) => file.untracked).length,
    lastCommit: parseLastCommit(lastCommitOutput),
    changedFiles
  };
}

export async function getRepoChangedFiles(repoPath: string): Promise<ChangedFileDto[]> {
  assertGitRepo(repoPath);
  const statusShort = await runGit(repoPath, ["status", "--short"]);

  return parseChangedFiles(splitLines(statusShort));
}

export async function getRecentCommitSubjects(
  repoPath: string,
  days: number
): Promise<string[]> {
  assertGitRepo(repoPath);
  const output = await runGit(repoPath, [
    "log",
    `--since=${days} days ago`,
    "--pretty=format:%s"
  ]).catch(() => "");

  return splitLines(output);
}

export async function getRecentCommitEntries(
  repoPath: string,
  days: number
): Promise<Array<{ time: string; message: string }>> {
  assertGitRepo(repoPath);
  const output = await runGit(repoPath, [
    "log",
    `--since=${days} days ago`,
    "--pretty=format:%ai%x09%s"
  ]).catch(() => "");

  return splitLines(output).map((line) => {
    const [time = "", ...messageParts] = line.split("\t");
    return {
      time,
      message: messageParts.join("\t")
    };
  });
}

export async function runGit(repoPath: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync("git", args, {
      cwd: repoPath,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: 1024 * 1024
    });

    return stdout;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new WorkspaceDashboardError("Git 命令执行失败", detail);
  }
}

export function parseChangedFiles(lines: string[]): ChangedFileDto[] {
  return lines.filter(Boolean).map((line) => {
    const indexStatus = line[0] ?? " ";
    const worktreeStatus = line[1] ?? " ";
    const rawPath = line.slice(3);
    const untracked = indexStatus === "?" && worktreeStatus === "?";
    const staged = !untracked && indexStatus !== " ";
    const unstaged = !untracked && worktreeStatus !== " ";
    const path = extractStatusPath(rawPath);

    return {
      path,
      status: getFileStatus(indexStatus, worktreeStatus, untracked),
      staged,
      unstaged,
      untracked
    };
  });
}

export function parseAheadBehind(line: string): AheadBehindStatus {
  const cleanLine = line.replace(/^##\s*/, "").trim();

  if (!cleanLine || cleanLine.startsWith("HEAD ")) {
    return {
      branch: null,
      upstream: null,
      ahead: 0,
      behind: 0
    };
  }

  const bracketMatch = cleanLine.match(/\[(?<meta>[^\]]+)\]/);
  const branchPart = cleanLine.replace(/\s*\[[^\]]+\]\s*$/, "");
  const [branchRaw, upstreamRaw] = branchPart.split("...");
  const meta = bracketMatch?.groups?.meta ?? "";
  const aheadMatch = meta.match(/ahead\s+(?<count>\d+)/);
  const behindMatch = meta.match(/behind\s+(?<count>\d+)/);

  return {
    branch: branchRaw || null,
    upstream: upstreamRaw || null,
    ahead: Number(aheadMatch?.groups?.count ?? 0),
    behind: Number(behindMatch?.groups?.count ?? 0)
  };
}

export function parseLastCommit(output: string): WorkspaceLastCommitDto | null {
  const trimmedOutput = output.trim();

  if (!trimmedOutput) {
    return null;
  }

  const [hash = "", author = "", time = "", ...messageParts] = trimmedOutput.split("\t");

  return {
    hash,
    author,
    time,
    message: messageParts.join("\t")
  };
}

function assertGitRepo(repoPath: string): void {
  if (!isGitRepo(repoPath)) {
    throw new WorkspaceDashboardError("目录不是 Git 仓库", repoPath);
  }
}

function splitLines(output: string): string[] {
  return output
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
}

function extractStatusPath(rawPath: string): string {
  const renameSeparator = " -> ";

  if (!rawPath.includes(renameSeparator)) {
    return rawPath.trim();
  }

  return rawPath.slice(rawPath.lastIndexOf(renameSeparator) + renameSeparator.length).trim();
}

function getFileStatus(
  indexStatus: string,
  worktreeStatus: string,
  untracked: boolean
): string {
  if (untracked) {
    return "untracked";
  }

  const combinedStatus = `${indexStatus}${worktreeStatus}`;

  if (combinedStatus.includes("R")) {
    return "renamed";
  }

  if (combinedStatus.includes("A")) {
    return "added";
  }

  if (combinedStatus.includes("D")) {
    return "deleted";
  }

  if (combinedStatus.includes("C")) {
    return "copied";
  }

  if (combinedStatus.includes("U")) {
    return "unmerged";
  }

  if (combinedStatus.includes("M")) {
    return "modified";
  }

  return "changed";
}
