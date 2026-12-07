# GY Code Design Implementation Plan

**Goal:** Add the real `gy-code-design` Codex skill, make its description available in Skill Hub’s existing backend-driven UI, and create a local discovery link without adding runtime UI capabilities.

**Architecture:** Keep `skills/gy-code-design` as the only maintained source. Map its read-only content into `apps/api/src/seed/seed-data.ts` with `source: "manual"`; reuse the generic skills UI; use unit, component, and smoke tests as data/display contracts.

## Constraints

- The registered display name is `GY Code Design`; directory, skill frontmatter, backend slug and discovery link use `gy-code-design`.
- Preserve existing user changes and patch only files required for this skill.
- The design skill itself does not edit product code. It emits evidence-based design materials and a prompt that authorizes a separate chat to implement.
- Design document, Mermaid diagram, and execution plan are separate conditional outputs.
- New or substantially changed methods and variables in future implementations must have Chinese comments; complex logic and large page-layout sections need intent comments.

## Task 1: Create the real skill

**Files:**

- Create `skills/gy-code-design/SKILL.md`
- Create `skills/gy-code-design/agents/openai.yaml`
- Create `skills/gy-code-design/references/deliverables.md`
- Create `skills/gy-code-design/references/handoff-prompt.md`

**Steps:**

1. Define explicit invocation and the design-only boundary.
2. Require project evidence before conclusions, and separate fact, inference, assumption and open question.
3. Add independent decisions for documents, Mermaid diagrams and execution plans.
4. Define a conditional question policy and direct low-risk decisions.
5. Require the final handoff prompt to authorize implementation in the new chat.
6. Run `quick_validate.py` and search for placeholders.

## Task 2: Define display contracts before the mapping

**Files:**

- Modify `apps/api/test/skills.service.spec.ts`
- Modify `apps/web/features/skills/__tests__/skill-shell.test.tsx`
- Modify `apps/web/tests/skills-smoke.spec.ts`

**Steps:**

1. Expect seven skills including `GY Code Design` in list, detail and requirement-category assertions.
2. Add a detail contract for conditional design artifacts and `$gy-code-design` usage.
3. Add a Web fixture-based search/category/select assertion, keeping production components data-agnostic.
4. Add the existing-path smoke test from search to `/skills/gy-code-design`.
5. Run targeted tests once before the mapping and confirm the API contract fails for the missing record.

## Task 3: Add the backend read-only mapping

**File:** Modify `apps/api/src/seed/seed-data.ts`

**Steps:**

1. Add `skill_gy_code_design` in the `requirementCategory` after `GY Requirement`.
2. Use `source: "manual"`, `ready` status and the six required content blocks (scenario, summary, notes, workflow, sections).
3. Keep content aligned with the repository skill and do not add frontend hardcoding.
4. Rerun the API and Web targeted tests.

## Task 4: Record product documentation

**Files:**

- Create `docs/03-gy-code-design-skill-spec.md`
- Create `docs/superpowers/specs/2026-08-26-gy-code-design-skill-design.md`
- Modify `docs/00-skill-hub-docs-index.md`
- Modify `docs/01-product-scope.md`
- Modify `docs/02-tech-stack-and-architecture.md`
- Modify `docs/seed-data.md`
- Modify `CODEX_EXECUTION_PLAN.md`

**Steps:**

1. Describe source, discovery, trigger, display boundary and output contract.
2. Include the Mermaid decision flow in the design document.
3. Add the seventh real skill to all relevant inventories and raise the manual-mapping count to seven.
4. Do not change page-design documentation because no page structure changes.

## Task 5: Validate and expose locally

**Steps:**

1. Run the skill validator and targeted API/Web Vitest commands.
2. Run the focused Playwright smoke test if the existing local browser/server environment is available; otherwise retain the test and report the exact infrastructure limitation.
3. Create `~/.agents/skills/gy-code-design` as a symlink to the repository source only after confirming that no conflicting file or link exists.
4. Run diff checks and inspect only the scoped changes.
5. Run fresh behavior samples using the skill and compare the result with baseline failures before claiming completion.
