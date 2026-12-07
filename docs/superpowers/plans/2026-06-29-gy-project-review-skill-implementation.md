# GY Project Review Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real `gy-project-review` Codex skill focused on reviewing uncommitted code, expose it through the user-level Codex discovery path, then sync the Skill Hub seed example to describe the same workflow.

**Architecture:** Keep the real skill as source-controlled files under `skills/gy-project-review`, link it from `~/.agents/skills/gy-project-review` for local Codex discovery, and keep Skill Hub as a read-only display layer backed by existing seed data. The skill contains no scripts in v1; its behavior is controlled by `SKILL.md` and `agents/openai.yaml`.

**Tech Stack:** Codex skill folder format, Markdown, YAML, TypeScript seed data, Vitest.

---

## File Structure

- Create: `skills/gy-project-review/SKILL.md`
  - Real Codex skill instructions. Must state that the primary review target is uncommitted and staged code.
- Create: `skills/gy-project-review/agents/openai.yaml`
  - Local Codex UI metadata. Default prompt should make `$gy-project-review 检查当前项目未提交代码` easy to use; desktop users can type `@gy` and select `GY Project Review`.
- Modify: `docs/03-gy-project-review-skill-spec.md`
  - Skill Hub display specification. Must stay clear that Skill Hub only displays the workflow and does not run it.
- Modify: `apps/api/src/seed/seed-data.ts`
  - Seed display content for `gy-project-review`.
- Create discovery link: `~/.agents/skills/gy-project-review`
  - Local Codex discovery entry linked to `skills/gy-project-review`.

## Task 1: Create Real Skill Source

**Files:**
- Create: `skills/gy-project-review/SKILL.md`
- Create: `skills/gy-project-review/agents/openai.yaml`

- [ ] **Step 1: Initialize the skill folder**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/init_skill.py gy-project-review --path skills --interface display_name="GY Project Review" --interface short_description="审查当前项目未提交代码的风险" --interface default_prompt="Use $gy-project-review to 检查当前项目未提交代码。"
```

Expected: `skills/gy-project-review` exists with `SKILL.md` and `agents/openai.yaml`.

- [ ] **Step 2: Replace `SKILL.md` with the real workflow**

Write `skills/gy-project-review/SKILL.md` with frontmatter:

```yaml
---
name: gy-project-review
description: Use when the user explicitly invokes $gy-project-review or @gy-project-review to review local uncommitted or staged code before commit or handoff, especially to inspect interaction paths, impact scope, regression risk, null-reference/runtime errors, compatibility issues, suggestions, and verification points.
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

Ensure `skills/gy-project-review/agents/openai.yaml` contains:

```yaml
interface:
  display_name: "GY Project Review"
  short_description: "审查当前项目未提交代码的风险"
  default_prompt: "Use $gy-project-review 检查当前项目未提交代码。"

policy:
  allow_implicit_invocation: false
```

## Task 2: Validate and Install the Skill Locally

**Files:**
- Read: `skills/gy-project-review/SKILL.md`
- Read: `skills/gy-project-review/agents/openai.yaml`
- Create discovery link: `~/.agents/skills/gy-project-review`

- [ ] **Step 1: Validate skill folder**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/gy-project-review
```

Expected: validation succeeds.

- [ ] **Step 2: Install the skill to local Codex**

Run:

```bash
mkdir -p ~/.agents/skills
ln -s /Users/liguangyao/Desktop/ai/SkillHub/skills/gy-project-review ~/.agents/skills/gy-project-review
```

Expected: `~/.agents/skills/gy-project-review/SKILL.md` resolves to the repository source.

- [ ] **Step 3: Verify installed files**

Run:

```bash
test "$(readlink ~/.agents/skills/gy-project-review)" = "/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-project-review"
```

Expected: no output.

## Task 3: Sync Skill Hub Display Spec

**Files:**
- Modify: `docs/03-gy-project-review-skill-spec.md`

- [ ] **Step 1: Update the display spec**

Edit the spec so it clearly states:

- Skill Hub only displays the `gy-project-review` workflow.
- The real skill exists separately for local Codex use.
- The review focus is current uncommitted and staged code.
- Skill Hub must not show run, edit, export, install, GitHub, MCP, or execution history controls.
- Recommended trigger examples include `$gy-project-review 检查当前项目未提交代码` and `@gy-project-review 检查当前项目未提交代码`.

- [ ] **Step 2: Check for forbidden MVP leakage**

Run:

```bash
rg -n "运行|编辑|导出|安装|GitHub|MCP" docs/03-gy-project-review-skill-spec.md
```

Expected: matches only appear in non-goal, prohibition, or future-scope wording.

## Task 4: Sync Backend Seed Content

**Files:**
- Modify: `apps/api/src/seed/seed-data.ts`
- Test: `apps/api/test/skills.service.spec.ts`

- [ ] **Step 1: Update `gy-project-review` seed fields**

Modify only the `skill_gy_project_review` object:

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
expect(detail.sections.some((section) => section.content.includes("$gy-project-review"))).toBe(true);
```

- [ ] **Step 3: Run API tests**

Run:

```bash
pnpm --filter api test
```

Expected: all API tests pass.

## Task 5: Final Verification

**Files:**
- Read: `skills/gy-project-review/SKILL.md`
- Read: `~/.agents/skills/gy-project-review/SKILL.md`
- Read: `apps/api/src/seed/seed-data.ts`
- Read: `docs/03-gy-project-review-skill-spec.md`

- [ ] **Step 1: Validate skill again**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/gy-project-review
```

Expected: validation succeeds.

- [ ] **Step 2: Verify the discovery link target**

Run:

```bash
test "$(readlink ~/.agents/skills/gy-project-review)" = "/Users/liguangyao/Desktop/ai/SkillHub/skills/gy-project-review"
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

- `docs/superpowers/specs/2026-06-29-gy-project-review-skill-design.md`
- `docs/superpowers/plans/2026-06-29-gy-project-review-skill-implementation.md`
- `skills/gy-project-review/SKILL.md`
- `skills/gy-project-review/agents/openai.yaml`
- `docs/03-gy-project-review-skill-spec.md`
- `apps/api/src/seed/seed-data.ts`
- `apps/api/test/skills.service.spec.ts`
