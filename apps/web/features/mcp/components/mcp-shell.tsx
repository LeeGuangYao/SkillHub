"use client";

import { Activity, Files, GitBranch, ListChecks, PlugZap, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import {
  getChangedFiles,
  getRepoStatus,
  getWorkspaceActivity,
  getWorkspaceDashboardInfo,
  getWorkspaceSummary,
  listRepos
} from "../api";
import { McpQueryProvider } from "./mcp-query-provider";

const DEFAULT_WORKSPACE_ROOT = "/Users/liguangyao/Desktop/homsom";

type McpAction =
  | "listRepos"
  | "summary"
  | "activity"
  | "repoStatus"
  | "changedFiles";

export function McpShell() {
  return (
    <McpQueryProvider>
      <McpShellContent />
    </McpQueryProvider>
  );
}

function McpShellContent() {
  const [workspaceRoot, setWorkspaceRoot] = useState(DEFAULT_WORKSPACE_ROOT);
  const [repoPath, setRepoPath] = useState("");
  const [maxDepth, setMaxDepth] = useState(2);
  const [maxRepos, setMaxRepos] = useState(50);
  const [days, setDays] = useState(7);
  const [maxFiles, setMaxFiles] = useState(100);
  const [resultTitle, setResultTitle] = useState("等待执行");
  const [result, setResult] = useState<unknown>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const infoQuery = useQuery({
    queryKey: ["workspace-dashboard-info"],
    queryFn: getWorkspaceDashboardInfo
  });
  const executeMutation = useMutation({
    mutationFn: executeAction,
    onSuccess(data, action) {
      setLocalError(null);
      setResultTitle(getActionLabel(action));
      setResult(data);
    },
    onError(error) {
      setLocalError(error instanceof Error ? error.message : "MCP 调用失败");
    }
  });

  function execute(action: McpAction) {
    if ((action === "repoStatus" || action === "changedFiles") && !repoPath.trim()) {
      setLocalError("请先填写仓库路径。");
      return;
    }

    executeMutation.mutate(action);
  }

  async function executeAction(action: McpAction): Promise<unknown> {
    switch (action) {
      case "listRepos":
        return listRepos({ workspaceRoot, maxDepth });
      case "summary":
        return getWorkspaceSummary({ workspaceRoot, maxDepth, maxRepos });
      case "activity":
        return getWorkspaceActivity({ workspaceRoot, days, maxDepth, maxRepos });
      case "repoStatus":
        return getRepoStatus({ repoPath: repoPath.trim() });
      case "changedFiles":
        return getChangedFiles({ repoPath: repoPath.trim(), maxFiles });
    }
  }

  const info = infoQuery.data;
  const errorMessage = localError ?? (infoQuery.isError ? "MCP 信息加载失败" : null);

  return (
    <div className="mcp-layout">
      <aside className="skill-sidebar">
        <div className="skill-brand">
          <span className="skill-brand-mark">S</span>
          <span>Skill Hub</span>
        </div>
        <nav className="skill-nav" aria-label="主导航">
          <Link className="skill-nav-item" href="/skills">
            <ListChecks size={18} aria-hidden="true" />
            技能
          </Link>
          <Link className="skill-nav-item active" href="/mcp">
            <PlugZap size={18} aria-hidden="true" />
            MCP
          </Link>
        </nav>
        <div className="skill-workspace">个人工作区</div>
      </aside>

      <main className="mcp-main">
        <header className="skill-main-header">
          <div>
            <h1 className="skill-title">MCP 工作台</h1>
            <p className="skill-subtitle">
              通过后端转发真实执行本地只读 MCP，也可以在 Codex 中直接调用。
            </p>
          </div>
        </header>

        <section className="mcp-info-grid" aria-label="MCP 信息">
          <article className="mcp-panel">
            <span className="mcp-panel-kicker">本地 Server</span>
            <h2>{info?.name ?? "gy-workspace-dashboard-mcp"}</h2>
            <p>{info?.description ?? "只读扫描本地多 Git 仓库工作区。"}</p>
          </article>
          <article className="mcp-panel">
            <span className="mcp-panel-kicker">SkillHub 后端转发</span>
            <h2>页面执行链路</h2>
            <p>{info?.skillHubUsage ?? "前端调用后端 API，后端作为 MCP Client 调用本地 MCP Server。"}</p>
          </article>
          <article className="mcp-panel">
            <span className="mcp-panel-kicker">Codex 直接调用</span>
            <h2>配置后直接使用</h2>
            <pre>{info?.directCodexUsage ?? "[mcp_servers.workspace-dashboard]"}</pre>
          </article>
          <article className="mcp-panel">
            <span className="mcp-panel-kicker">只读执行</span>
            <h2>安全边界</h2>
            <p>只查询仓库、分支、改动、风险和最近活动，不提交、不推送、不拉取、不启动项目。</p>
          </article>
        </section>

        <section className="mcp-console" aria-label="MCP 执行">
          <div className="mcp-controls">
            <label className="mcp-field">
              <span>工作区目录</span>
              <input
                value={workspaceRoot}
                onChange={(event) => setWorkspaceRoot(event.target.value)}
              />
            </label>
            <div className="mcp-inline-fields">
              <label className="mcp-field compact">
                <span>扫描深度</span>
                <input
                  min={0}
                  max={8}
                  type="number"
                  value={maxDepth}
                  onChange={(event) => setMaxDepth(Number(event.target.value))}
                />
              </label>
              <label className="mcp-field compact">
                <span>最多仓库</span>
                <input
                  min={1}
                  max={200}
                  type="number"
                  value={maxRepos}
                  onChange={(event) => setMaxRepos(Number(event.target.value))}
                />
              </label>
              <label className="mcp-field compact">
                <span>最近天数</span>
                <input
                  min={1}
                  max={90}
                  type="number"
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value))}
                />
              </label>
            </div>
            <div className="mcp-actions">
              <button onClick={() => execute("listRepos")} type="button">
                <Search size={16} aria-hidden="true" />
                扫描仓库列表
              </button>
              <button onClick={() => execute("summary")} type="button">
                <GitBranch size={16} aria-hidden="true" />
                执行工作区总览
              </button>
              <button onClick={() => execute("activity")} type="button">
                <Activity size={16} aria-hidden="true" />
                最近活动
              </button>
            </div>

            <label className="mcp-field">
              <span>单仓库路径</span>
              <input
                placeholder="/Users/liguangyao/Desktop/homsom/TMC.H5"
                value={repoPath}
                onChange={(event) => setRepoPath(event.target.value)}
              />
            </label>
            <div className="mcp-inline-fields">
              <label className="mcp-field compact">
                <span>最多文件</span>
                <input
                  min={1}
                  max={500}
                  type="number"
                  value={maxFiles}
                  onChange={(event) => setMaxFiles(Number(event.target.value))}
                />
              </label>
            </div>
            <div className="mcp-actions">
              <button onClick={() => execute("repoStatus")} type="button">
                <GitBranch size={16} aria-hidden="true" />
                查看仓库状态
              </button>
              <button onClick={() => execute("changedFiles")} type="button">
                <Files size={16} aria-hidden="true" />
                查看改动文件
              </button>
            </div>
          </div>

          <div className="mcp-result">
            <div className="mcp-result-header">
              <h2>{executeMutation.isPending ? "正在执行" : resultTitle}</h2>
              <span>{executeMutation.isPending ? "后端转发中" : "JSON 结果"}</span>
            </div>
            {errorMessage ? <p className="mcp-error">{errorMessage}</p> : null}
            {executeMutation.isPending ? (
              <div className="mcp-loading">正在通过后端转发执行 MCP...</div>
            ) : result ? (
              <pre>{JSON.stringify(result, null, 2)}</pre>
            ) : (
              <div className="mcp-empty">选择一个只读动作后，这里会展示 MCP 返回的 JSON。</div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function getActionLabel(action: McpAction): string {
  switch (action) {
    case "listRepos":
      return "仓库列表";
    case "summary":
      return "工作区总览";
    case "activity":
      return "最近活动";
    case "repoStatus":
      return "仓库状态";
    case "changedFiles":
      return "改动文件";
  }
}
