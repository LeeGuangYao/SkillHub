# gy-workspace-dashboard-mcp

本地多项目工作台 MCP Server。第一阶段只读，用于扫描指定工作区下的 Git 仓库状态，帮助 Codex 或 SkillHub 页面整理未提交改动、分支同步状态、依赖和环境配置风险、最近活动。

## 安全边界

- 只执行只读 Git 命令：`git status`、`git branch`、`git log`。
- 不执行 `commit`、`push`、`pull`、`merge`、`checkout`。
- 不安装依赖，不启动项目。
- 不读取源码正文。
- 只读取必要元信息：`.git` 标记、`package.json`、lock 文件存在性、Git 状态和提交信息。
- 不读取 `.env` 文件正文，只根据改动文件路径识别风险。
- Git 命令使用 `execFile`，不拼接 shell 字符串。

## 构建

```bash
pnpm --filter gy-workspace-dashboard-mcp build
```

## Codex 直接配置

```toml
[mcp_servers.workspace-dashboard]
command = "node"
args = ["/absolute/path/to/SkillHub/packages/workspace-dashboard-mcp/dist/index.js"]
```

示例提问：

```text
用 workspace-dashboard MCP 扫描 /Users/liguangyao/Desktop/homsom，告诉我哪些项目有未提交改动。
```

```text
帮我做一个下班前检查，看看 homsom 目录下哪些项目有未提交、未 push、落后远程的问题。
```

```text
根据最近 7 天本地仓库活动，帮我整理一份周报素材，按项目列出来。
```

```text
帮我看一下 TMC.H5 当前 Git 状态和改动文件。
```

## SkillHub 页面使用

SkillHub 前端 `/mcp` 页面不会直接启动本地进程。页面调用 SkillHub 后端 API，后端作为 MCP Client 启动并调用本 MCP Server，然后把 JSON 结果返回给页面。

链路：

```text
SkillHub /mcp -> NestJS API -> MCP Client -> gy-workspace-dashboard-mcp -> JSON result
```

## Tools

### list_repos

扫描工作区内的 Git 仓库。

```json
{
  "workspaceRoot": "/Users/liguangyao/Desktop/homsom",
  "maxDepth": 2
}
```

### get_repo_status

查看单个 Git 仓库状态。

```json
{
  "repoPath": "/Users/liguangyao/Desktop/homsom/TMC.H5"
}
```

### get_changed_files

查看单个仓库当前改动文件列表。

```json
{
  "repoPath": "/Users/liguangyao/Desktop/homsom/TMC.H5",
  "maxFiles": 100
}
```

### get_workspace_summary

返回工作区多仓库总览和风险提示。

```json
{
  "workspaceRoot": "/Users/liguangyao/Desktop/homsom",
  "maxDepth": 2,
  "maxRepos": 50
}
```

### get_workspace_activity

统计最近 N 天工作区活动。

```json
{
  "workspaceRoot": "/Users/liguangyao/Desktop/homsom",
  "days": 7,
  "maxDepth": 2,
  "maxRepos": 50
}
```
