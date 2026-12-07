import { existsSync, lstatSync, readdirSync, statSync } from "node:fs";
import { basename, relative, resolve, sep } from "node:path";

import type { WorkspaceRepoListItemDto } from "./types.js";

const EXCLUDED_DIRS = new Set([
  "node_modules",
  "dist",
  "build",
  ".git",
  ".next",
  ".nuxt",
  "coverage",
  ".turbo"
]);

export function listWorkspaceRepos(
  workspaceRootInput: string,
  maxDepthInput = 2,
  maxRepos = Number.POSITIVE_INFINITY
): { workspaceRoot: string; repos: WorkspaceRepoListItemDto[] } {
  const workspaceRoot = resolveDirectory(workspaceRootInput, "工作区目录不存在或不是目录");
  const maxDepth = clampInteger(maxDepthInput, 2, 0, 8);
  const repos: WorkspaceRepoListItemDto[] = [];

  scanDirectory(workspaceRoot, workspaceRoot, 0, maxDepth, repos, maxRepos);
  repos.sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));

  return {
    workspaceRoot,
    repos
  };
}

export function resolveRepoPath(repoPathInput: string): string {
  return resolveDirectory(repoPathInput, "仓库目录不存在或不是目录");
}

export function clampInteger(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.trunc(value ?? fallback)));
}

function scanDirectory(
  workspaceRoot: string,
  currentPath: string,
  depth: number,
  maxDepth: number,
  repos: WorkspaceRepoListItemDto[],
  maxRepos: number
): void {
  if (repos.length >= maxRepos || depth > maxDepth) {
    return;
  }

  if (isGitRepoMarkerPresent(currentPath)) {
    const relativePath = relative(workspaceRoot, currentPath) || ".";
    repos.push({
      id: toRepoId(relativePath, basename(currentPath)),
      name: basename(currentPath),
      path: currentPath,
      relativePath,
      isGitRepo: true
    });
    return;
  }

  for (const entry of safeReadDir(currentPath)) {
    if (repos.length >= maxRepos) {
      return;
    }

    if (EXCLUDED_DIRS.has(entry)) {
      continue;
    }

    const entryPath = resolve(currentPath, entry);

    if (!isDirectoryWithoutFollowingSymlink(entryPath)) {
      continue;
    }

    scanDirectory(workspaceRoot, entryPath, depth + 1, maxDepth, repos, maxRepos);
  }
}

function resolveDirectory(pathInput: string, message: string): string {
  const resolvedPath = resolve(pathInput);

  if (!existsSync(resolvedPath) || !statSync(resolvedPath).isDirectory()) {
    throw new Error(message);
  }

  return resolvedPath;
}

function isGitRepoMarkerPresent(directoryPath: string): boolean {
  const gitPath = resolve(directoryPath, ".git");

  if (!existsSync(gitPath)) {
    return false;
  }

  const stat = lstatSync(gitPath);
  return stat.isDirectory() || stat.isFile();
}

function isDirectoryWithoutFollowingSymlink(pathInput: string): boolean {
  try {
    const stat = lstatSync(pathInput);
    return stat.isDirectory() && !stat.isSymbolicLink();
  } catch {
    return false;
  }
}

function safeReadDir(directoryPath: string): string[] {
  try {
    return readdirSync(directoryPath);
  } catch {
    return [];
  }
}

function toRepoId(relativePath: string, fallback: string): string {
  const base = relativePath === "." ? fallback : relativePath;
  return base.split(sep).join("__").replace(/[^a-zA-Z0-9_.-]+/g, "-");
}
