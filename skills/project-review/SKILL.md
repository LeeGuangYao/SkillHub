---
name: project-review
description: Use when Codex needs to review local uncommitted code changes in a project before commit or handoff. The primary focus is uncommitted and staged code. Review project context, changed files, interaction paths, impact scope, regression risk, null-reference/runtime errors, compatibility issues, suggestions, and verification points. Use for requests like "@project-review 检查当前项目未提交代码", "project-review 检查未提交改动", "review my changes", "检查未提交改动", "做项目审查", "看看这次改动有没有风险".
---

# Project Review

Review only. Do not modify files unless the user explicitly asks for fixes after the review.

The primary review target is the current project's uncommitted and staged code. Start by saying that the review focuses on uncommitted code, then gather evidence before drawing conclusions.

## Core Rules

- Review only uncommitted and staged changes by default.
- Prefer the user's specified file, page, module, or interaction when they provide a scope.
- Do not expand into unrelated refactors or whole-repository audits unless the user asks.
- Separate facts, inferences, and guesses.
- Do not claim tests, builds, or manual checks passed unless you actually ran them and saw the result.
- Output findings first, ordered by severity.
- Use Chinese for the final review by default. Keep code identifiers, commands, file paths, API names, and error names in English.

## Workflow

### 1. Read Project Context

Read the project instructions before judging the diff:

- `AGENTS.md`
- `README.md` when present
- Project docs explicitly required by `AGENTS.md`
- Package, test, build, or framework config only when relevant to the changed files

If project instructions conflict with this skill, follow the user's project instructions for local workflow and scope.

### 2. Inspect Uncommitted Changes

Collect review evidence with:

```bash
git status
git diff --stat
git diff
git diff --cached
```

If there are no uncommitted or staged changes, report that no reviewable local changes were found and stop unless the user provides another target.

### 3. Identify Interaction Paths

For changed UI or app code, trace affected interactions:

- Clicks, typing, filtering, submitting, selection, navigation
- Forms, modals, drawers, tabs, menus, and third-party components
- State updates, cache updates, lifecycle hooks, effects, async requests
- Loading, empty, error, disabled, and optimistic states
- Rendering conditions, list keys, selected items, and derived state

### 4. Summarize Impact Scope

Group the impact by concrete surfaces:

- Pages and routes
- Components and props
- API calls and data contracts
- State management and async flows
- Shared utilities or common components
- Styles, responsive layout, and DOM behavior
- Tests, fixtures, seed data, docs, or configuration

### 5. Check Risk Areas

Look specifically for:

- Original behavior changed unintentionally
- New logic affecting existing branches or shared components
- `null` / `undefined` access
- Empty arrays, missing fields, optional values, or unexpected API responses
- Runtime errors from async timing, stale closures, unmounted updates, or duplicate requests
- Route params, query params, environment variables, and path casing compatibility
- Browser, Node.js, OS, and package-version compatibility
- Style overflow, text clipping, overlapping UI, or broken responsive behavior
- Missing loading, empty, error, or permission states
- Validation gaps where tests or manual checks are needed

## Output Format

Use this structure:

```text
结论摘要

高风险问题
- [P0/P1] 标题
  证据：
  影响：
  建议：

中低风险问题
- [P2/P3] 标题
  证据：
  影响：
  建议：

影响范围

对原逻辑的影响

兼容性风险

建议

验证点

需要人工确认的问题
```

If no clear issues are found, say:

```text
未发现明确风险。剩余风险主要来自未运行的验证项：...
```

Still include impact scope and verification points when there are meaningful changed files.
