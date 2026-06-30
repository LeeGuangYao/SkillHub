# Project Review Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and locally install a real `project-review` Codex skill focused on reviewing uncommitted code, then sync the Skill Hub seed example to describe the same workflow.

**Architecture:** Keep the real skill as source-controlled files under `skills/project-review`, install a copy into `~/.codex/skills/project-review` for local Codex discovery, and keep Skill Hub as a read-only display layer backed by existing seed data. The skill contains no scripts in v1; its behavior is controlled by `SKILL.md` and `agents/openai.yaml`.

**Tech Stack:** Codex skill folder format, Markdown, YAML, TypeScript seed data, Vitest.

---

## File Structure

- Create: `skills/project-review/SKILL.md`
  - Real Codex skill instructions. Must state that the primary review target is uncommitted and staged code.
- Create: `skills/project-review/agents/openai.yaml`
  - Local Codex UI metadata. Default prompt should make `@project-review 检查当前项目未提交代码` easy to use.
- Modify: `docs/03-project-review-skill-spec.md`
  - Skill Hub display specification. Must stay clear that Skill Hub only displays the workflow and does not run it.
- Modify: `apps/api/src/seed/seed-data.ts`
  - Seed display content for `project-review`.
- Install copy: `~/.codex/skills/project-review`
  - Local Codex installation target, copied from `skills/project-review`.

## Task 1: Create Real Skill Source

**Files:**
- Create: `skills/project-review/SKILL.md`
- Create: `skills/project-review/agents/openai.yaml`

- [ ] **Step 1: Initialize the skill folder**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/init_skill.py project-review --path skills --interface display_name="Project Review" --interface short_description="审查当前项目未提交代码的风险" --interface default_prompt="Use $project-review to 检查当前项目未提交代码。"
```

Expected: `skills/project-review` exists with `SKILL.md` and `agents/openai.yaml`.

- [ ] **Step 2: Replace `SKILL.md` with the real workflow**

Write `skills/project-review/SKILL.md` with frontmatter:

```yaml
---
name: project-review
description: Use when Codex needs to review local uncommitted code changes in a project before commit or handoff. The primary focus is uncommitted and staged code. Review project context, changed files, interaction paths, impact scope, regression risk, null-reference/runtime errors, compatibility issues, suggestions, and verification points. Use for requests like "@project-review 检查当前项目未提交代码", "project-review 检查未提交改动", "review my changes", "检查未提交改动", "做项目审查", "看看这次改动有没有风险".
---
```

Body requirements:

- Start with "Review only. Do not modify files unless the user explicitly asks for fixes after the review."
- State that the primary review target is uncommitted and staged code.
- Require project background reading before review.
- Require `git status`, `git diff --stat`, `git diff`, and `git diff --cached`.
- Include checks for interaction flows, impact scope, regression risk, null/undefined access, runtime errors, compatibility, loading/empty/error states, and verification gaps.
- Output findings first, ordered by severity.
- Default output language is Chinese.

- [ ] **Step 3: Update `agents/openai.yaml` for local usage**

Ensure `skills/project-review/agents/openai.yaml` contains:

```yaml
interface:
  display_name: "Project Review"
  short_description: "审查当前项目未提交代码的风险"
  default_prompt: "Use $project-review to 检查当前项目未提交代码。"

policy:
  allow_implicit_invocation: true
```

## Task 2: Validate and Install the Skill Locally

**Files:**
- Read: `skills/project-review/SKILL.md`
- Read: `skills/project-review/agents/openai.yaml`
- Install copy: `~/.codex/skills/project-review`

- [ ] **Step 1: Validate skill folder**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/project-review
```

Expected: validation succeeds.

- [ ] **Step 2: Install the skill to local Codex**

Run:

```bash
mkdir -p ~/.codex/skills
cp -R skills/project-review ~/.codex/skills/project-review
```

Expected: `~/.codex/skills/project-review/SKILL.md` exists and matches source.

- [ ] **Step 3: Verify installed files**

Run:

```bash
diff -qr skills/project-review ~/.codex/skills/project-review
```

Expected: no output.

## Task 3: Sync Skill Hub Display Spec

**Files:**
- Modify: `docs/03-project-review-skill-spec.md`

- [ ] **Step 1: Update the display spec**

Edit the spec so it clearly states:

- Skill Hub only displays the `project-review` workflow.
- The real skill exists separately for local Codex use.
- The review focus is current uncommitted and staged code.
- Skill Hub must not show run, edit, export, install, GitHub, MCP, or execution history controls.
- Recommended trigger examples include `@project-review 检查当前项目未提交代码` and `project-review 检查未提交改动`.

- [ ] **Step 2: Check for forbidden MVP leakage**

Run:

```bash
rg -n "运行|编辑|导出|安装|GitHub|MCP" docs/03-project-review-skill-spec.md
```

Expected: matches only appear in non-goal, prohibition, or future-scope wording.

## Task 4: Sync Backend Seed Content

**Files:**
- Modify: `apps/api/src/seed/seed-data.ts`
- Test: `apps/api/test/skills.service.spec.ts`

- [ ] **Step 1: Update `project-review` seed fields**

Modify only the `skill_project_review` object:

- `summary`: focus on reviewing uncommitted and staged code.
- `status`: keep `ready`.
- `version`: update to `1.3.0`.
- `usageScenarios`: include local Codex review of uncommitted code.
- `outputSummary`: match the real skill output sections.
- `notes`: clarify no automatic edits and no fake test claims.
- `workflowSteps`: align with the real skill workflow.
- `sections`: include overview, local trigger examples, workflow, output structure, check focus, notes, and roadmap.

- [ ] **Step 2: Strengthen the API unit test**

Update `apps/api/test/skills.service.spec.ts` detail test to assert:

```ts
expect(detail.summary).toContain("未提交代码");
expect(detail.workflowSteps.map((step) => step.title)).toContain("审查未提交代码");
expect(detail.sections.some((section) => section.content.includes("@project-review"))).toBe(true);
```

- [ ] **Step 3: Run API tests**

Run:

```bash
pnpm --filter api test
```

Expected: all API tests pass.

## Task 5: Final Verification

**Files:**
- Read: `skills/project-review/SKILL.md`
- Read: `~/.codex/skills/project-review/SKILL.md`
- Read: `apps/api/src/seed/seed-data.ts`
- Read: `docs/03-project-review-skill-spec.md`

- [ ] **Step 1: Validate skill again**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/project-review
```

Expected: validation succeeds.

- [ ] **Step 2: Verify source and install copy match**

Run:

```bash
diff -qr skills/project-review ~/.codex/skills/project-review
```

Expected: no output.

- [ ] **Step 3: Run focused type/test verification**

Run:

```bash
pnpm --filter api test
pnpm --filter api typecheck
```

Expected: both commands exit 0.

- [ ] **Step 4: Inspect working tree**

Run:

```bash
git status --short
```

Expected changed paths:

- `docs/superpowers/specs/2026-06-29-project-review-skill-design.md`
- `docs/superpowers/plans/2026-06-29-project-review-skill-implementation.md`
- `skills/project-review/SKILL.md`
- `skills/project-review/agents/openai.yaml`
- `docs/03-project-review-skill-spec.md`
- `apps/api/src/seed/seed-data.ts`
- `apps/api/test/skills.service.spec.ts`
