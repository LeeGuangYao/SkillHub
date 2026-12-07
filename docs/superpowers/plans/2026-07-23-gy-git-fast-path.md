# GY Git Fast Path Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a deterministic two-call fast path for every GY Git mode while keeping full review work exclusive to explicit `codereview`.

**Architecture:** A Python standard-library helper exposes read-only `preview` and mutating `execute` commands. Codex derives the summary and commit message from preview once; execute performs the complete commit, push, or push-and-merge workflow and returns verified JSON without further Git calls.

**Tech Stack:** Python 3 standard library, `unittest`, Git CLI, Markdown skill instructions, NestJS seed DTOs, Vitest.

## Global Constraints

- Keep the public invocations unchanged: `commit`, `push`, `push merge <target>`, each optionally followed by `codereview`.
- Non-`codereview` modes use the deterministic fast path and default to `git add -A`.
- `codereview` is the only mode that runs semantic review or project validation.
- Never force push, reset, clean, stash, amend, rebase, squash, auto-resolve conflicts, delete branches, create tags, create PRs, or bypass hooks.
- Use repository `skills/gy-git` as the only source; the existing `~/.agents/skills/gy-git` symlink remains the discovery entry.
- Keep Skill Hub read-only and data-driven.
- Preserve existing unrelated worktree changes.
- Do not commit or push the SkillHub repository during this implementation.
- Do not dispatch subagents because the current agent policy allows them only after an explicit user request.

---

### Task 1: Preview Contract

**Files:**
- Create: `skills/gy-git/scripts/gy_git_test.py`
- Create: `skills/gy-git/scripts/gy_git.py`

**Interfaces:**
- Produces: `preview --mode {commit,push,push-merge} [--target BRANCH] [--path PATH] [--repo DIR]`.
- Produces JSON with `status`, `mode`, `repo`, `source_branch`, `changed_paths`, `remotes`, `upstream`, `diff`, `diff_truncated`, `blocked_reasons`, and `timings_ms`.

- [ ] **Step 1: Write the failing preview test**

Create a temporary Git repository, commit a base file, modify it, invoke preview, and assert:

```python
result = run_cli("preview", "--mode", "push", "--repo", str(repo))
assert result.returncode == 0
payload = json.loads(result.stdout)
assert payload["status"] == "ready"
assert payload["source_branch"] == "feature/test"
assert payload["changed_paths"] == ["example.txt"]
assert "updated" in payload["diff"]
```

- [ ] **Step 2: Run test to verify RED**

Run:

```bash
python3 -m unittest skills/gy-git/scripts/gy_git_test.py -v
```

Expected: FAIL because `skills/gy-git/scripts/gy_git.py` does not exist.

- [ ] **Step 3: Implement preview**

Use only `argparse`, `json`, `pathlib`, `subprocess`, and `time`. Execute Git with
argument arrays and `shell=False`. Parse porcelain status, detect in-progress
operations, resolve local remote/upstream information without network, and emit
one JSON document.

- [ ] **Step 4: Run preview test to verify GREEN**

Run the same unittest command. Expected: preview test PASS.

---

### Task 2: Fast Commit and Push

**Files:**
- Modify: `skills/gy-git/scripts/gy_git_test.py`
- Modify: `skills/gy-git/scripts/gy_git.py`

**Interfaces:**
- Produces: `execute --mode {commit,push} --message TEXT [--remote REMOTE] [--path PATH] [--repo DIR]`.
- Returns exit `0` for success/no-op, `2` for pre-write blocks, and `3` for partial failure.

- [ ] **Step 1: Add failing integration tests**

Use a temporary bare repository as `origin`. Assert:

```python
payload = execute(repo, mode="push", message="update example")
assert payload["status"] == "success"
assert payload["commit"]["created"] is True
assert payload["source_push"]["pushed"] is True
assert payload["worktree_clean"] is True
assert remote_branch_exists(remote, "feature/test")
```

Also assert commit mode does not push, clean push publishes existing local commits,
multiple remotes block before staging, and default scope includes tracked and
untracked changes.

- [ ] **Step 2: Run tests to verify RED**

Expected: FAIL because execute is not implemented.

- [ ] **Step 3: Implement commit and push**

Re-run preflight before writes. Resolve the remote before staging. Reject missing
messages when changes exist. Stage all changes by default or only repeated
`--path` values. Commit only when the index is non-empty. Push through upstream,
or use `git push --set-upstream REMOTE HEAD` for a unique remote.

- [ ] **Step 4: Run tests to verify GREEN**

Expected: all preview, commit, and push tests PASS.

---

### Task 3: Safety and Push-Merge

**Files:**
- Modify: `skills/gy-git/scripts/gy_git_test.py`
- Modify: `skills/gy-git/scripts/gy_git.py`

**Interfaces:**
- Produces: `execute --mode push-merge --target BRANCH --message TEXT`.
- Produces `target_merge` and always reports `final_branch`.

- [ ] **Step 1: Add failing safety and merge tests**

Cover:

```text
detached HEAD -> exit 2, no staging
unmerged paths -> exit 2
.env/private key -> exit 2, no staging
successful push-merge -> both remote branches updated, source restored
merge conflict -> merge aborted, source restored, exit 3
target push rejection -> target remains local, source restored, exit 3
```

- [ ] **Step 2: Run tests to verify RED**

Expected: new safety and merge tests FAIL.

- [ ] **Step 3: Implement safety and merge workflow**

Validate high-risk paths and high-confidence credential content before staging.
Capture source branch, push it first, require a clean worktree, update target with
`pull --ff-only`, merge source, push target, and restore source. Abort only merges
started by the script.

- [ ] **Step 4: Run tests to verify GREEN**

Expected: all helper tests PASS with no live network dependency.

---

### Task 4: Route GY Git Through the Helper

**Files:**
- Modify: `skills/gy-git/SKILL.md`
- Verify: `skills/gy-git/agents/openai.yaml`
- Modify: `skills/gy-git/scripts/gy_git_test.py`

**Interfaces:**
- Consumes: helper preview/execute commands from Tasks 1–3.
- Produces: unchanged user invocation contract with a two-call direct workflow.

- [ ] **Step 1: Add failing static contract assertions**

Assert SKILL.md contains:

```text
scripts/gy_git.py preview
scripts/gy_git.py execute
git add -A
最多两次工具调用
只有 codereview 执行代码审查
```

Also assert direct mode forbids `ls-remote`, reflog, repeated status/diff, and
intermediate progress messages.

- [ ] **Step 2: Run tests to verify RED**

Expected: static assertions FAIL against the current skill.

- [ ] **Step 3: Rewrite SKILL.md**

Keep parsing and safety rules concise. Route all modes through preview/execute.
For `codereview`, run review between preview and execute. In direct mode, do not
reread injected skill content or perform any extra Git commands.

- [ ] **Step 4: Validate metadata and tests**

Run:

```bash
python3 /Users/liguangyao/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/gy-git
python3 -m unittest skills/gy-git/scripts/gy_git_test.py -v
```

Expected: both PASS. Keep the existing one-chip UI metadata and invocation text.

---

### Task 5: Synchronize Skill Hub

**Files:**
- Modify: `apps/api/src/seed/seed-data.ts`
- Modify: `apps/api/test/skills.service.spec.ts`
- Modify: `apps/web/features/skills/__tests__/skill-shell.test.tsx`
- Modify: `docs/03-gy-git-skill-spec.md`
- Modify: `docs/seed-data.md`

**Interfaces:**
- Produces: `source: "manual"` read-only GY Git details that match the helper.

- [ ] **Step 1: Add failing backend assertions**

Assert GY Git details mention:

```text
非 codereview 使用确定性快速脚本
默认 git add -A
最多两次工具调用和一次授权
只有 codereview 执行完整代码审查
```

- [ ] **Step 2: Run API test to verify RED**

Run:

```bash
pnpm --filter api exec vitest run test/skills.service.spec.ts
```

Expected: new assertions FAIL against existing seed text.

- [ ] **Step 3: Update seed, frontend fixture, and docs**

Keep production frontend components unchanged. Synchronize summary, notes,
workflow steps, sections, test fixture, detailed spec, and local skill data notes.

- [ ] **Step 4: Run target tests**

Run:

```bash
pnpm --filter api exec vitest run test/skills.service.spec.ts
pnpm --filter web exec vitest run features/skills/__tests__/skill-shell.test.tsx
```

Expected: all target tests PASS.

---

### Task 6: Final Verification

**Files:**
- Verify all files above.
- Verify: `~/.agents/skills/gy-git`.

- [ ] **Step 1: Run helper tests and skill validation**

- [ ] **Step 2: Run API/Web type checks and target tests**

- [ ] **Step 3: Run the existing GY Git Playwright smoke test**

- [ ] **Step 4: Verify the symlink still resolves to the repository source**

- [ ] **Step 5: Run `git diff --check` on scoped tracked files**

- [ ] **Step 6: Review `git status` and confirm no unrelated files were changed**

Do not create a commit or push the SkillHub repository.

