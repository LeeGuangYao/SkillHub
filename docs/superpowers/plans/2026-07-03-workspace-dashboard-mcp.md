# Workspace Dashboard MCP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a read-only local workspace dashboard MCP server that Codex can call directly and SkillHub can call through its backend.

**Architecture:** Add `packages/workspace-dashboard-mcp` as a stdio MCP server. Add shared DTOs in `packages/shared`, a NestJS MCP gateway in `apps/api`, and a `/mcp` page in `apps/web` that calls the backend gateway and displays real tool results.

**Tech Stack:** TypeScript, Node.js `execFile`, MCP TypeScript SDK, Zod, NestJS, Next.js App Router, TanStack Query, Vitest.

---

### Task 1: Shared Workspace Dashboard Types

**Files:**
- Create: `packages/shared/src/workspace-dashboard.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/src/workspace-dashboard.test.ts`

- [ ] **Step 1: Write shared type tests**

```ts
import { describe, expect, it } from "vitest";

import { WORKSPACE_DASHBOARD_TOOLS } from "./workspace-dashboard";

describe("workspace dashboard shared constants", () => {
  it("lists the read-only MCP tools exposed by the dashboard", () => {
    expect(WORKSPACE_DASHBOARD_TOOLS).toEqual([
      "list_repos",
      "get_repo_status",
      "get_changed_files",
      "get_workspace_summary",
      "get_workspace_activity"
    ]);
  });
});
```

- [ ] **Step 2: Run shared tests to verify RED**

Run: `pnpm --filter @skillhub/shared test -- workspace-dashboard`
Expected: FAIL because `workspace-dashboard` exports do not exist.

- [ ] **Step 3: Add DTOs and exports**

Create `WorkspaceDashboardToolName`, request DTOs, response DTOs, risk DTOs, changed-file DTOs, and `WORKSPACE_DASHBOARD_TOOLS`.

- [ ] **Step 4: Run shared tests to verify GREEN**

Run: `pnpm --filter @skillhub/shared test -- workspace-dashboard`
Expected: PASS.

### Task 2: Local MCP Server Package

**Files:**
- Create: `packages/workspace-dashboard-mcp/package.json`
- Create: `packages/workspace-dashboard-mcp/tsconfig.json`
- Create: `packages/workspace-dashboard-mcp/src/git-status.ts`
- Create: `packages/workspace-dashboard-mcp/src/workspace-scan.ts`
- Create: `packages/workspace-dashboard-mcp/src/package-metadata.ts`
- Create: `packages/workspace-dashboard-mcp/src/workspace-tools.ts`
- Create: `packages/workspace-dashboard-mcp/src/index.ts`
- Create: `packages/workspace-dashboard-mcp/src/__tests__/git-status.test.ts`
- Create: `packages/workspace-dashboard-mcp/src/__tests__/workspace-tools.test.ts`
- Create: `packages/workspace-dashboard-mcp/README.md`

- [ ] **Step 1: Write parser and tool behavior tests**

Test `git status --short` parsing, `git status -sb` ahead/behind parsing, package manager detection, risk detection for lock files and env-like paths, and non-Git path rejection.

- [ ] **Step 2: Run MCP package tests to verify RED**

Run: `pnpm --filter gy-workspace-dashboard-mcp test`
Expected: FAIL because package and implementation do not exist.

- [ ] **Step 3: Implement read-only helpers**

Use `execFile("git", args, { cwd, timeout })`, never shell strings. Scan only inside `workspaceRoot`, skip excluded directories, and treat `.git` file or directory as a repo marker.

- [ ] **Step 4: Register MCP tools**

Register `list_repos`, `get_repo_status`, `get_changed_files`, `get_workspace_summary`, and `get_workspace_activity`. Each tool returns `content: [{ type: "text", text: JSON.stringify(result, null, 2) }]`; errors return `isError: true` and JSON error text.

- [ ] **Step 5: Run MCP package tests to verify GREEN**

Run: `pnpm --filter gy-workspace-dashboard-mcp test`
Expected: PASS.

### Task 3: Backend MCP Gateway

**Files:**
- Create: `apps/api/src/mcp/mcp.module.ts`
- Create: `apps/api/src/mcp/mcp.controller.ts`
- Create: `apps/api/src/mcp/workspace-dashboard-client.service.ts`
- Create: `apps/api/test/workspace-dashboard-client.service.spec.ts`
- Modify: `apps/api/src/app.module.ts`
- Modify: `apps/api/package.json`

- [ ] **Step 1: Write backend gateway tests**

Test that `WorkspaceDashboardClientService` calls MCP tools by name and parses JSON text responses. Test that MCP error responses become readable API errors.

- [ ] **Step 2: Run backend tests to verify RED**

Run: `pnpm --filter api test -- workspace-dashboard-client`
Expected: FAIL because the service does not exist.

- [ ] **Step 3: Implement MCP client service**

Use MCP SDK client + stdio transport to launch `packages/workspace-dashboard-mcp/dist/index.js`. Keep one client process per API process, lazily connect on first request, and close on module destroy.

- [ ] **Step 4: Implement REST endpoints**

Expose `GET /api/mcp/workspace-dashboard/info`, `POST /api/mcp/workspace-dashboard/list-repos`, `POST /api/mcp/workspace-dashboard/repo-status`, `POST /api/mcp/workspace-dashboard/changed-files`, `POST /api/mcp/workspace-dashboard/summary`, and `POST /api/mcp/workspace-dashboard/activity`.

- [ ] **Step 5: Run backend tests to verify GREEN**

Run: `pnpm --filter api test -- workspace-dashboard-client`
Expected: PASS.

### Task 4: Frontend MCP Page

**Files:**
- Create: `apps/web/app/mcp/page.tsx`
- Create: `apps/web/features/mcp/api.ts`
- Create: `apps/web/features/mcp/components/mcp-shell.tsx`
- Create: `apps/web/features/mcp/components/mcp-query-provider.tsx`
- Create: `apps/web/features/mcp/__tests__/mcp-shell.test.tsx`
- Modify: `apps/web/features/skills/components/skill-shell.tsx`
- Modify: `apps/web/app/globals.css`

- [ ] **Step 1: Write frontend tests**

Test that the page shows `MCP`, `gy-workspace-dashboard-mcp`, direct Codex usage, backend forwarding usage, and a workspace summary execution button.

- [ ] **Step 2: Run frontend tests to verify RED**

Run: `pnpm --filter web test -- mcp-shell`
Expected: FAIL because the MCP page and components do not exist.

- [ ] **Step 3: Implement `/mcp` page**

Add a Chinese UI with the `MCP` sidebar item, workspace root input, read-only action buttons, result panel, loading state, empty state, and error state. Do not add write-operation controls.

- [ ] **Step 4: Run frontend tests to verify GREEN**

Run: `pnpm --filter web test -- mcp-shell`
Expected: PASS.

### Task 5: Documentation and Verification

**Files:**
- Modify: `AGENTS.md`
- Modify: `docs/00-skill-hub-docs-index.md`
- Modify: `docs/01-product-scope.md`
- Modify: `docs/02-tech-stack-and-architecture.md`
- Modify: `docs/04-frontend-page-design.md`
- Modify: `package.json`
- Modify: `turbo.json`

- [ ] **Step 1: Update docs**

Replace the old “first version does not connect MCP” boundary with “first version includes one read-only local MCP workspace dashboard exposed through SkillHub and direct Codex configuration.”

- [ ] **Step 2: Install required dependencies**

Run: `pnpm install`
Expected: dependencies for MCP SDK and Zod are available locally and lockfile is updated.

- [ ] **Step 3: Run package verification**

Run: `pnpm --filter @skillhub/shared test`, `pnpm --filter gy-workspace-dashboard-mcp test`, `pnpm --filter api test`, and `pnpm --filter web test`.

- [ ] **Step 4: Run type and build verification**

Run: `pnpm typecheck` and `pnpm build`.

- [ ] **Step 5: Manual smoke path**

Build MCP server, start API and web when feasible, open `/mcp`, run workspace summary for `/Users/liguangyao/Desktop/homsom`, and confirm the frontend shows JSON returned through the backend MCP gateway.
