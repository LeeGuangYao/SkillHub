from __future__ import annotations

import json
import importlib.util
import os
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
from pathlib import Path


SCRIPT = Path(__file__).with_name("gy_git.py")
SPEC = importlib.util.spec_from_file_location("gy_git", SCRIPT)
ENGINE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ENGINE)


def run_command(
    args: list[str],
    *,
    cwd: Path,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        args,
        cwd=cwd,
        check=check,
        capture_output=True,
        text=True,
    )


def git(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return run_command(["git", *args], cwd=repo)


def git_path_exists_for_test(repo: Path, name: str) -> bool:
    path = git(repo, "rev-parse", "--git-path", name).stdout.strip()
    candidate = Path(path)
    if not candidate.is_absolute():
        candidate = repo / candidate
    return candidate.exists()


class GyGitCliTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.root = Path(self.temp_dir.name)
        self.remote = self.root / "remote.git"
        self.repo = self.root / "repo"
        run_command(["git", "init", "--bare", str(self.remote)], cwd=self.root)
        self.repo.mkdir()
        git(self.repo, "init")
        git(self.repo, "config", "user.name", "GY Git Test")
        git(self.repo, "config", "user.email", "gy-git@example.test")
        git(self.repo, "checkout", "-b", "feature/test")
        (self.repo / "example.txt").write_text("base\n", encoding="utf-8")
        git(self.repo, "add", "example.txt")
        git(self.repo, "commit", "-m", "base")
        git(self.repo, "remote", "add", "origin", str(self.remote))

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def run_cli(self, *args: str) -> subprocess.CompletedProcess[str]:
        if args[0] == "execute" and "--expected-snapshot" not in args:
            preview_args = ["preview"]
            index = 1
            while index < len(args):
                width = 1 if args[index] == "--review" else 2
                if args[index] != "--message":
                    preview_args.extend(args[index:index + width])
                index += width
            preview = self.payload(self.run_cli(*preview_args))
            args = (*args, "--expected-snapshot", preview.get("snapshot", "unavailable"))
        return run_command(
            [sys.executable, str(SCRIPT), *args, "--repo", str(self.repo)],
            cwd=self.repo,
            check=False,
        )

    def payload(self, result: subprocess.CompletedProcess[str]) -> dict[str, object]:
        try:
            return json.loads(result.stdout)
        except json.JSONDecodeError as error:
            self.fail(
                f"Expected JSON output, got stdout={result.stdout!r}, "
                f"stderr={result.stderr!r}: {error}"
            )

    def remote_ref_exists(self, branch: str, remote: Path | None = None) -> bool:
        result = run_command(
            [
                "git",
                "--git-dir",
                str(remote or self.remote),
                "show-ref",
                "--verify",
                f"refs/heads/{branch}",
            ],
            cwd=self.root,
            check=False,
        )
        return result.returncode == 0

    def test_run_commits_without_preview_or_message(self) -> None:
        (self.repo / "example.txt").write_text("ordinary update\n")
        result = self.run_cli("run", "--mode", "commit")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        payload = self.payload(result)
        self.assertIn("example.txt", payload["commit"]["subject"])
        self.assertNotIn("ordinary update", result.stdout)
        self.assertNotIn("diff", payload)
        self.assertGreater(payload["git_process_count"], 0)

    def test_pending_history_does_not_rescan_inherited_env(self) -> None:
        (self.repo / ".env").write_text("LEGACY=fixture\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "published baseline")
        git(self.repo, "push", "-u", "origin", "feature/test")
        (self.repo / "example.txt").write_text("ordinary\n")
        result = self.run_cli("execute", "--mode", "push", "--message", "ordinary")
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_snapshot_ignores_index_cache_and_unrelated_refs(self) -> None:
        (self.repo / "example.txt").write_text("reviewed\n")
        before = self.payload(self.run_cli("preview", "--mode", "commit"))["snapshot"]
        git(self.repo, "update-index", "--index-version", "4")
        git(self.repo, "branch", "unrelated")
        after = self.payload(self.run_cli("preview", "--mode", "commit"))["snapshot"]
        self.assertEqual(before, after)

    def test_first_push_merge_with_inherited_env_publishes_both_branches(self) -> None:
        (self.repo / ".env").write_text("LEGACY=fixture\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "published environment")
        git(self.repo, "push", "origin", "HEAD:refs/heads/develop")
        (self.repo / "example.txt").write_text("black screen update\n")

        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")

        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertTrue(self.payload(result)["commit"]["created"])
        for branch in ("feature/test", "develop"):
            self.assertEqual(git(self.remote, "show", f"{branch}:example.txt").stdout, "black screen update\n")
        self.assertEqual(git(self.repo, "branch", "--show-current").stdout.strip(), "feature/test")

    def test_first_push_merge_blocks_env_changed_then_restored(self) -> None:
        (self.repo / ".env").write_text("LEGACY=fixture\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "published environment")
        git(self.repo, "push", "origin", "HEAD:refs/heads/develop")
        (self.repo / ".env").write_text("LEGACY=changed\n")
        git(self.repo, "commit", "-am", "change environment")
        git(self.repo, "revert", "--no-edit", "HEAD")

        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")

        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertIn(".env (pending history)", result.stdout)
        self.assertFalse(self.remote_ref_exists("feature/test"))

    def test_first_push_merge_uses_actual_push_destination(self) -> None:
        (self.repo / ".env").write_text("LEGACY=fixture\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "environment on fetch remote only")
        git(self.repo, "push", "origin", "HEAD:refs/heads/develop")
        destination = self.root / "destination.git"
        git(self.repo, "init", "--bare", str(destination))
        git(self.repo, "remote", "set-url", "--push", "origin", str(destination))

        preview = self.run_cli("preview", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(preview.returncode, 2, preview.stdout)
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")

        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertIn(".env (pending history)", result.stdout)
        self.assertFalse(self.remote_ref_exists("feature/test", destination))

    def test_snapshot_reads_only_changed_worktree_files(self) -> None:
        (self.repo / "unchanged.txt").write_text("unchanged\n")
        git(self.repo, "add", "unchanged.txt")
        git(self.repo, "commit", "-m", "fixture")
        (self.repo / "example.txt").write_text("changed\n")
        args = ENGINE.parser().parse_args(["preview", "--mode", "commit"])
        original = Path.read_bytes
        reads = []
        def record(path):
            reads.append(path)
            return original(path)
        with mock.patch.object(Path, "read_bytes", record):
            ENGINE.preflight(self.repo, args)
        self.assertNotIn(self.repo / "unchanged.txt", reads)
        self.assertNotIn(self.repo / ".git" / "index", reads)

    def test_history_scanning_uses_bounded_git_processes(self) -> None:
        for index in range(90):
            (self.repo / f"file-{index}.txt").write_text(str(index))
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "many published files")
        base = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        (self.repo / "example.txt").write_text("single change\n")
        git(self.repo, "commit", "-am", "single change")
        with mock.patch.object(ENGINE.subprocess, "run", wraps=subprocess.run) as calls:
            self.assertEqual(ENGINE.scan_history(self.repo, f"{base}..HEAD"), [])
        self.assertLessEqual(calls.call_count, 7)
        self.assertFalse(any("ls-tree" in call.args[0] for call in calls.call_args_list))

    def test_preview_shares_content_budget_between_all_files(self) -> None:
        (self.repo / "example.txt").write_text("z" * 500)
        for index in range(5):
            (self.repo / f"new-{index}.txt").write_text("x" * 500)
        payload = self.payload(self.run_cli("preview", "--mode", "commit", "--max-diff-chars", "100"))
        self.assertLessEqual(len(payload["diff"]) + sum(len(item["content"]) for item in payload["untracked_files"]), 100)
        self.assertTrue(payload["snapshot"])

    def test_review_flag_is_bound_to_snapshot(self) -> None:
        normal = self.payload(self.run_cli("preview", "--mode", "commit"))
        review = self.payload(self.run_cli("preview", "--mode", "commit", "--review"))
        self.assertNotEqual(normal["snapshot"], review["snapshot"])
        result = self.run_cli("execute", "--mode", "commit", "--review", "--expected-snapshot", normal["snapshot"])
        self.assertEqual(result.returncode, 2)

    def test_run_handles_remote_target_advance_internally(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        external = self.root / "external"
        run_command(["git", "clone", "-b", "develop", str(self.remote), str(external)], cwd=self.root)
        git(external, "config", "user.name", "external")
        git(external, "config", "user.email", "external@example.test")
        (external / "remote.txt").write_text("new target\n")
        git(external, "add", "remote.txt")
        git(external, "commit", "-m", "advance target")
        git(external, "push", "origin", "develop")
        (self.repo / "source.txt").write_text("source\n")
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(git(self.repo, "show", "develop:remote.txt").stdout, "new target\n")
        self.assertEqual(git(self.repo, "show", "develop:source.txt").stdout, "source\n")
        self.assertEqual(self.payload(result)["final_branch"], "feature/test")

    def test_failed_scan_retains_timings(self) -> None:
        (self.repo / ".env").write_text("SECRET=fixture\n")
        payload = self.payload(self.run_cli("preview", "--mode", "commit"))
        self.assertIn("preflight", payload["timings_ms"])
        self.assertIn("snapshot", payload["timings_ms"])
        self.assertGreater(payload["git_process_count"], 0)

    def test_history_checks_new_sensitive_path_for_reused_blob(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        (self.repo / ".env").write_bytes((self.repo / "example.txt").read_bytes())
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "reuse published blob")
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertIn(".env", result.stdout)

    def test_history_checks_secret_added_then_deleted(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        credential = "AKIA" + "Z" * 16
        (self.repo / "temporary.txt").write_text(credential)
        git(self.repo, "add", "temporary.txt")
        git(self.repo, "commit", "-m", "temporary content")
        git(self.repo, "rm", "temporary.txt")
        git(self.repo, "commit", "-m", "delete content")
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertNotIn(credential, result.stdout)

    def test_merge_inherited_published_sensitive_path_is_not_new(self) -> None:
        git(self.repo, "branch", "side")
        (self.repo / ".env").write_text("published fixture\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "published environment")
        git(self.repo, "push", "-u", "origin", "feature/test")
        git(self.repo, "switch", "side")
        (self.repo / "side.txt").write_text("side\n")
        git(self.repo, "add", "side.txt")
        git(self.repo, "commit", "-m", "side")
        git(self.repo, "switch", "feature/test")
        git(self.repo, "merge", "--no-edit", "side")
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_merge_resolution_secret_is_scanned(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        git(self.repo, "switch", "-c", "side")
        (self.repo / "example.txt").write_text("side\n")
        git(self.repo, "commit", "-am", "side")
        git(self.repo, "switch", "feature/test")
        (self.repo / "example.txt").write_text("source\n")
        git(self.repo, "commit", "-am", "source")
        run_command(["git", "merge", "side"], cwd=self.repo, check=False)
        credential = "AKIA" + "Z" * 16
        (self.repo / "example.txt").write_text(credential)
        git(self.repo, "add", "example.txt")
        git(self.repo, "commit", "-m", "resolve")
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertNotIn(credential, result.stdout)

    def test_run_detects_change_appearing_during_stage(self) -> None:
        (self.repo / "example.txt").write_text("authorized\n")
        args = ENGINE.parser().parse_args(["run", "--mode", "commit", "--repo", str(self.repo)])
        original = ENGINE.stage_changes
        before = git(self.repo, "rev-parse", "HEAD").stdout
        def concurrent_stage(repo, paths):
            (repo / "concurrent.txt").write_text("not inspected\n")
            original(repo, paths)
        with mock.patch.object(ENGINE, "stage_changes", concurrent_stage):
            payload, code = ENGINE.execute_workflow(args)
        self.assertEqual(code, 3, payload)
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)

    def test_run_blocks_concurrent_staging_of_existing_outside_change(self) -> None:
        (self.repo / "outside.txt").write_text("base\n")
        git(self.repo, "add", "outside.txt")
        git(self.repo, "commit", "-m", "outside baseline")
        (self.repo / "example.txt").write_text("selected\n")
        (self.repo / "outside.txt").write_text("outside change\n")
        before = git(self.repo, "rev-parse", "HEAD").stdout
        args = ENGINE.parser().parse_args(["run", "--mode", "commit", "--path", "example.txt", "--repo", str(self.repo)])
        original = ENGINE.stage_changes
        def concurrent_stage(repo, paths):
            original(repo, paths)
            git(repo, "add", "outside.txt")
        with mock.patch.object(ENGINE, "stage_changes", concurrent_stage):
            payload, code = ENGINE.execute_workflow(args)
        self.assertEqual(code, 3, payload)
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)

    def test_run_allows_staging_to_cancel_net_changes(self) -> None:
        before = git(self.repo, "rev-parse", "HEAD").stdout
        (self.repo / "example.txt").write_text("staged intermediate\n")
        git(self.repo, "add", "example.txt")
        (self.repo / "example.txt").write_text("base\n")
        result = self.run_cli("run", "--mode", "commit")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertFalse(self.payload(result)["commit"]["created"])
        self.assertTrue(self.payload(result)["worktree_clean"])
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)

    def test_source_push_records_success_when_upstream_config_fails(self) -> None:
        (self.repo / "example.txt").write_text("published\n")
        hook = self.repo / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\ntouch .git/config.lock\n')
        hook.chmod(0o755)
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 3, result.stdout)
        payload = self.payload(result)
        self.assertIsInstance(payload["source_push"], dict)
        pushed = payload["source_push"]
        self.assertTrue(pushed["pushed"])
        self.assertIn("post_push_error", pushed)
        published = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "feature/test"], cwd=self.root).stdout.strip()
        self.assertEqual(pushed["oid"], published)
        self.assertEqual(pushed["refspec"], published + ":refs/heads/feature/test")

    def test_target_push_records_success_when_upstream_config_fails(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("published\n")
        hook = self.repo / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\nif [ "$(git branch --show-current)" = develop ]; then touch .git/config.lock; fi\n')
        hook.chmod(0o755)
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(result.returncode, 3, result.stdout)
        payload = self.payload(result)
        pushed = payload["target_merge"]
        self.assertTrue(pushed["pushed"])
        self.assertIn("post_push_error", pushed)
        published = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "develop"], cwd=self.root).stdout.strip()
        self.assertEqual(pushed["oid"], published)
        self.assertEqual(pushed["refspec"], published + ":refs/heads/develop")
        self.assertEqual(payload["final_branch"], "feature/test")

    def test_precommit_hook_secret_is_not_pushed(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        published = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        hook = self.repo / ".git" / "hooks" / "pre-commit"
        credential = "AKIA" + "Z" * 16
        hook.write_text('#!/bin/sh\nprintf "' + credential + '\\n" > hook.txt\ngit add hook.txt\n')
        hook.chmod(0o755)
        (self.repo / "example.txt").write_text("authorized\n")
        result = self.run_cli("run", "--mode", "push")
        self.assertEqual(result.returncode, 3, result.stdout)
        self.assertNotIn(credential, result.stdout)
        remote = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "feature/test"], cwd=self.root).stdout.strip()
        self.assertEqual(remote, published)
        self.assertIn("scan_history", self.payload(result)["timings_ms"])

    def test_pre_push_hook_moving_source_stops_before_target_merge(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("authorized\n")
        hook = self.repo / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\ngit -c core.hooksPath=/dev/null commit --allow-empty -m hook-move\n')
        hook.chmod(0o755)
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(result.returncode, 3, result.stdout)
        payload = self.payload(result)
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertIsNone(payload["target_merge"])
        self.assertFalse(payload["source_push"]["local_ref_matches_pushed_oid"])
        self.assertEqual(git(self.repo, "show", "develop:example.txt").stdout, "base\n")

    def test_pre_push_hook_moving_target_reports_published_oid(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("authorized\n")
        hook = self.repo / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\nif [ "$(git branch --show-current)" = develop ]; then\n git -c core.hooksPath=/dev/null commit --allow-empty -m hook-move\nfi\n')
        hook.chmod(0o755)
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(result.returncode, 3, result.stdout)
        payload = self.payload(result)
        self.assertTrue(payload["target_merge"]["pushed"])
        self.assertFalse(payload["target_merge"]["local_ref_matches_pushed_oid"])
        self.assertEqual(payload["final_branch"], "feature/test")

    def test_post_merge_hook_dirty_state_stops_target_push(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("authorized\n")
        hook = self.repo / ".git" / "hooks" / "post-merge"
        hook.write_text('#!/bin/sh\nprintf "hook output\\n" > generated.txt\n')
        hook.chmod(0o755)
        result = self.run_cli("run", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(result.returncode, 3, result.stdout)
        payload = self.payload(result)
        self.assertFalse(payload["target_merge"]["pushed"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertFalse(payload["worktree_clean"])

    def test_push_does_not_publish_matching_other_branch(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        git(self.repo, "branch", "other")
        git(self.repo, "push", "origin", "other")
        before = git(self.repo, "rev-parse", "other").stdout.strip()
        (self.repo / "example.txt").write_text("next\n")
        git(self.repo, "commit", "-am", "next")
        git(self.repo, "branch", "-f", "other", "HEAD")
        git(self.repo, "config", "push.default", "matching")
        result = self.run_cli("execute", "--mode", "push")
        self.assertEqual(result.returncode, 0, result.stderr)
        actual = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "other"], cwd=self.root).stdout.strip()
        self.assertEqual(actual, before)

    def test_preview_blocks_removed_credential_without_output(self) -> None:
        credential = "AKIA" + "Z" * 16
        (self.repo / "example.txt").write_text(credential + "\n")
        git(self.repo, "commit", "-am", "synthetic fixture")
        (self.repo / "example.txt").write_text("removed\n")
        result = self.run_cli("preview", "--mode", "commit")
        self.assertEqual(result.returncode, 2)
        self.assertNotIn(credential, result.stdout)
        self.assertEqual(self.payload(result)["diff"], "")

    def test_push_blocks_deleted_sensitive_history(self) -> None:
        (self.repo / ".env").write_text("SYNTHETIC=invalid\n")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "fixture")
        git(self.repo, "rm", ".env")
        git(self.repo, "commit", "-m", "remove fixture")
        result = self.run_cli("execute", "--mode", "push")
        self.assertEqual(result.returncode, 2)
        self.assertFalse(self.remote_ref_exists("feature/test"))

    def test_preview_scans_large_file_to_end(self) -> None:
        credential = "AKIA" + "Z" * 16
        (self.repo / "large.txt").write_text("x" * 2_000_001 + "\n" + credential)
        result = self.run_cli("preview", "--mode", "commit")
        self.assertEqual(result.returncode, 2)
        self.assertNotIn(credential, result.stdout)

    def test_preview_includes_untracked_text(self) -> None:
        (self.repo / "new.txt").write_text("untracked review evidence\n")
        result = self.run_cli("preview", "--mode", "commit")
        self.assertEqual(result.returncode, 0)
        self.assertIn("untracked review evidence", result.stdout)

    def test_preview_blocks_missing_remote(self) -> None:
        git(self.repo, "remote", "remove", "origin")
        result = self.run_cli("preview", "--mode", "push")
        self.assertEqual(result.returncode, 2)

    def test_preview_blocks_outside_staged_scope(self) -> None:
        (self.repo / "outside.txt").write_text("outside\n")
        git(self.repo, "add", "outside.txt")
        result = self.run_cli("preview", "--mode", "commit", "--path", "example.txt")
        self.assertEqual(result.returncode, 2)

    def test_execute_blocks_changed_snapshot_before_staging(self) -> None:
        preview = self.payload(self.run_cli("preview", "--mode", "commit"))
        self.assertIsInstance(preview.get("snapshot"), str)
        (self.repo / "new.txt").write_text("unreviewed\n")
        before = git(self.repo, "rev-parse", "HEAD").stdout
        result = self.run_cli("execute", "--mode", "commit", "--message", "must block", "--expected-snapshot", preview["snapshot"])
        self.assertEqual(result.returncode, 2)
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)
        self.assertEqual(git(self.repo, "diff", "--cached", "--name-only").stdout, "")

    def test_push_uses_slash_remote_and_configured_upstream_ref(self) -> None:
        git(self.repo, "remote", "rename", "origin", "team/origin")
        git(self.repo, "push", "-u", "team/origin", "HEAD:refs/heads/published")
        (self.repo / "example.txt").write_text("configured ref\n")
        result = self.run_cli("execute", "--mode", "push", "--message", "configured ref")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertTrue(self.remote_ref_exists("published"))
        self.assertFalse(self.remote_ref_exists("feature/test"))
        self.assertEqual(self.payload(result)["source_push"]["remote"], "team/origin")

    def test_push_ignores_pushremote_force_mirror_and_tag_configuration(self) -> None:
        backup = self.root / "backup.git"
        run_command(["git", "init", "--bare", str(backup)], cwd=self.root)
        git(self.repo, "remote", "add", "backup", str(backup))
        git(self.repo, "push", "-u", "origin", "feature/test")
        git(self.repo, "config", "branch.feature/test.pushRemote", "backup")
        git(self.repo, "config", "remote.origin.push", "+refs/heads/*:refs/heads/*")
        git(self.repo, "config", "remote.origin.mirror", "true")
        git(self.repo, "config", "push.followTags", "true")
        git(self.repo, "branch", "extra")
        git(self.repo, "tag", "-a", "secret-tag", "-m", "tag fixture")
        result = self.run_cli("execute", "--mode", "push")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertFalse(self.remote_ref_exists("extra"))
        self.assertFalse(self.remote_ref_exists("feature/test", backup))
        tags = run_command(["git", "--git-dir", str(self.remote), "tag"], cwd=self.root).stdout
        self.assertEqual(tags, "")

    def test_push_merge_explicit_remote_applies_to_target(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        git(self.repo, "branch", "--set-upstream-to", "origin/develop", "develop")
        backup = self.root / "backup.git"
        run_command(["git", "init", "--bare", str(backup)], cwd=self.root)
        git(self.repo, "remote", "add", "backup", str(backup))
        git(self.repo, "push", "backup", "develop")
        before = git(self.repo, "rev-parse", "develop").stdout.strip()
        (self.repo / "example.txt").write_text("backup only\n")
        result = self.run_cli("execute", "--mode", "push-merge", "--target", "develop", "--remote", "backup", "--message", "backup")
        self.assertEqual(result.returncode, 0, result.stdout)
        origin_after = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "develop"], cwd=self.root).stdout.strip()
        self.assertEqual(origin_after, before)
        backup_text = run_command(["git", "--git-dir", str(backup), "show", "develop:example.txt"], cwd=self.root).stdout
        self.assertEqual(backup_text, "backup only\n")

    def test_snapshot_binds_content_index_head_and_operation(self) -> None:
        (self.repo / "example.txt").write_text("reviewed\n")
        for mutation in ("content", "index", "head", "mode", "path", "remote", "target"):
            with self.subTest(mutation=mutation):
                preview = self.payload(self.run_cli("preview", "--mode", "commit"))
                options = ["execute", "--mode", "commit", "--message", "must block", "--expected-snapshot", preview["snapshot"]]
                if mutation == "content":
                    (self.repo / "example.txt").write_text("changed since preview\n")
                elif mutation == "index":
                    git(self.repo, "add", "example.txt")
                elif mutation == "head":
                    git(self.repo, "commit", "--allow-empty", "-m", "concurrent change")
                elif mutation == "mode":
                    options[2] = "push"
                else:
                    options += ["--" + mutation, {"path": "example.txt", "remote": "origin", "target": "develop"}[mutation]]
                before = git(self.repo, "rev-parse", "HEAD").stdout
                result = self.run_cli(*options)
                self.assertEqual(result.returncode, 2, result.stdout)
                self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)

    def test_execute_requires_snapshot(self) -> None:
        (self.repo / "new.txt").write_text("unreviewed\n")
        result = run_command([sys.executable, str(SCRIPT), "execute", "--mode", "commit", "--message", "must block", "--repo", str(self.repo)], cwd=self.repo, check=False)
        self.assertEqual(result.returncode, 2)
        self.assertEqual(git(self.repo, "diff", "--cached", "--name-only").stdout, "")

    def test_review_includes_synced_target_changes_and_local_unpushed_changes(self) -> None:
        base = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "-b", "develop")
        (self.repo / "target.txt").write_text("published target change\n")
        git(self.repo, "add", "target.txt")
        git(self.repo, "commit", "-m", "published target change")
        git(self.repo, "push", "-u", "origin", "develop")
        published_target = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "feature/test")
        (self.repo / "example.txt").write_text("source change\n")
        git(self.repo, "commit", "-am", "source change")
        evidence = self.payload(self.run_cli("preview", "--mode", "push-merge", "--target", "develop", "--review"))["review_evidence"]
        self.assertIn("published target change", evidence["target_commits_diff"])
        self.assertIn("published target change", evidence["target_diff"])
        self.assertEqual(evidence["merge_base_oid"], base)
        self.assertEqual(evidence["effective_target_oid"], published_target)
        self.assertTrue(evidence["merge_evidence_available"])
        git(self.repo, "checkout", "develop")
        (self.repo / "local-target.txt").write_text("unpublished target change\n")
        git(self.repo, "add", "local-target.txt")
        git(self.repo, "commit", "-m", "unpublished target change")
        local_target = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "feature/test")
        evidence = self.payload(self.run_cli("preview", "--mode", "push-merge", "--target", "develop", "--review"))["review_evidence"]
        self.assertIn("published target change", evidence["target_commits_diff"])
        self.assertIn("unpublished target change", evidence["target_commits_diff"])
        self.assertIn("unpublished target change", evidence["target_unpublished_commits_diff"])
        self.assertEqual(evidence["effective_target_oid"], local_target)
        self.assertEqual(evidence["target_tracking_oid"], published_target)

    def test_review_uses_tracking_target_when_local_target_will_fast_forward(self) -> None:
        base = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "-b", "develop")
        (self.repo / "remote-target.txt").write_text("target update required before merge\n")
        git(self.repo, "add", "remote-target.txt")
        git(self.repo, "commit", "-m", "remote target update")
        git(self.repo, "push", "-u", "origin", "develop")
        effective_target = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "feature/test")
        git(self.repo, "branch", "-f", "develop", base)
        (self.repo / "example.txt").write_text("source change\n")
        git(self.repo, "commit", "-am", "source change")
        preview = self.payload(self.run_cli("preview", "--mode", "push-merge", "--target", "develop", "--review"))
        evidence = preview["review_evidence"]
        self.assertIn("target update required before merge", evidence["target_commits_diff"])
        self.assertIn("target update required before merge", evidence["target_diff"])
        self.assertEqual(evidence["target_local_oid"], base)
        self.assertEqual(evidence["effective_target_oid"], effective_target)
        self.assertEqual(evidence["target_ref"], "refs/remotes/origin/develop")
        self.assertTrue(evidence["merge_evidence_available"])
        result = self.run_cli("execute", "--mode", "push-merge", "--target", "develop", "--review", "--expected-snapshot", preview["snapshot"])
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(git(self.repo, "show", "develop:remote-target.txt").stdout, "target update required before merge\n")

    def test_unborn_initial_commit_preview_and_execute(self) -> None:
        self.repo = self.root / "unborn"
        self.repo.mkdir()
        git(self.repo, "init", "-b", "main")
        git(self.repo, "config", "user.name", "GY Git Test")
        git(self.repo, "config", "user.email", "gy-git@example.test")
        (self.repo / "README.md").write_text("initial content\n")
        preview_result = self.run_cli("preview", "--mode", "commit", "--review")
        self.assertEqual(preview_result.returncode, 0, preview_result.stdout)
        preview = self.payload(preview_result)
        self.assertEqual(preview["changed_paths"], ["README.md"])
        self.assertEqual(preview["untracked_files"][0]["content"], "initial content\n")
        result = self.run_cli("execute", "--mode", "commit", "--message", "initial commit", "--review", "--expected-snapshot", preview["snapshot"])
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(git(self.repo, "show", "HEAD:README.md").stdout, "initial content\n")
        self.assertEqual(git(self.repo, "rev-list", "--count", "HEAD").stdout.strip(), "1")

    def test_unborn_initial_push_creates_commit_and_upstream(self) -> None:
        self.repo = self.root / "unborn"
        self.repo.mkdir()
        git(self.repo, "init", "-b", "main")
        git(self.repo, "config", "user.name", "GY Git Test")
        git(self.repo, "config", "user.email", "gy-git@example.test")
        git(self.repo, "remote", "add", "origin", str(self.remote))
        (self.repo / "README.md").write_text("initial content\n")
        result = self.run_cli("execute", "--mode", "push", "--message", "initial push")
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertTrue(self.remote_ref_exists("main"))
        self.assertEqual(self.payload(result)["source_push"]["upstream"], "origin/main")

    def test_unborn_empty_repository_reports_actionable_block(self) -> None:
        self.repo = self.root / "unborn"
        self.repo.mkdir()
        git(self.repo, "init", "-b", "main")
        result = self.run_cli("preview", "--mode", "commit")
        self.assertEqual(result.returncode, 2)
        payload = self.payload(result)
        self.assertEqual(payload.get("blocked_reasons"), ["No commits or selected changes exist; add files before the initial commit"])
        self.assertIsInstance(payload["snapshot"], str)

    def test_review_returns_all_commits_and_complete_diff(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        for index in range(22):
            git(self.repo, "commit", "--allow-empty", "-m", f"review {index}")
        (self.repo / "example.txt").write_text("x" * 21000 + "\ncomplete-tail\n")
        (self.repo / "new.txt").write_text("untracked-tail\n")
        (self.repo / "binary.dat").write_bytes(b"\x00\xff")
        normal = self.payload(self.run_cli("preview", "--mode", "push"))
        review = self.payload(self.run_cli("preview", "--mode", "push", "--review"))
        self.assertNotEqual(normal["snapshot"], review["snapshot"])
        self.assertTrue(normal["diff_truncated"])
        self.assertTrue(normal["unpublished_commits_truncated"])
        self.assertEqual(len(review["unpublished_commits"]), 22)
        self.assertFalse(review["diff_truncated"])
        self.assertIn("complete-tail", review["diff"])
        files = {item["path"]: item for item in review["untracked_files"]}
        self.assertTrue(files["binary.dat"]["binary"])
        self.assertEqual(files["new.txt"]["content"], "untracked-tail\n")
        self.assertIn("review 0", review["review_evidence"]["commits_diff"])

    def test_literal_scope_does_not_expand_globs(self) -> None:
        (self.repo / "literal*.txt").write_text("selected\n")
        (self.repo / "literal-other.txt").write_text("unselected\n")
        result = self.run_cli("execute", "--mode", "commit", "--path", "literal*.txt", "--message", "literal")
        self.assertEqual(result.returncode, 0, result.stdout)
        tracked = git(self.repo, "ls-files").stdout.splitlines()
        self.assertIn("literal*.txt", tracked)
        self.assertNotIn("literal-other.txt", tracked)

    def test_preview_blocks_index_credential_removed_from_worktree(self) -> None:
        credential = "AKIA" + "Z" * 16
        (self.repo / "example.txt").write_text(credential + "\n")
        git(self.repo, "add", "example.txt")
        (self.repo / "example.txt").write_text("safe again\n")
        result = self.run_cli("preview", "--mode", "commit")
        self.assertEqual(result.returncode, 2)
        self.assertNotIn(credential, result.stdout)

    def test_shallow_history_blocks_incomplete_security_check(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        shallow = self.root / "shallow"
        run_command(["git", "clone", "--depth", "1", "--branch", "feature/test", self.remote.as_uri(), str(shallow)], cwd=self.root)
        self.repo = shallow
        self.assertEqual(self.run_cli("preview", "--mode", "push").returncode, 0)
        self.assertEqual(self.run_cli("preview", "--mode", "commit").returncode, 0)
        git(self.repo, "update-ref", "-d", "refs/remotes/origin/feature/test")
        result = self.run_cli("preview", "--mode", "push")
        self.assertEqual(result.returncode, 2)
        self.assertEqual(self.payload(result)["status"], "blocked")

    def test_force_push_config_cannot_overwrite_remote_history(self) -> None:
        git(self.repo, "push", "-u", "origin", "feature/test")
        base = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "commit", "--allow-empty", "-m", "remote commit")
        git(self.repo, "push", "origin", "feature/test")
        remote_before = git(self.repo, "rev-parse", "HEAD").stdout.strip()
        git(self.repo, "checkout", "-b", "local-divergence", base)
        git(self.repo, "commit", "--allow-empty", "-m", "local commit")
        git(self.repo, "config", "branch.local-divergence.remote", "origin")
        git(self.repo, "config", "branch.local-divergence.merge", "refs/heads/feature/test")
        git(self.repo, "config", "remote.origin.push", "+refs/heads/local-divergence:refs/heads/feature/test")
        result = self.run_cli("execute", "--mode", "push")
        self.assertEqual(result.returncode, 3, result.stdout)
        remote_after = run_command(["git", "--git-dir", str(self.remote), "rev-parse", "feature/test"], cwd=self.root).stdout.strip()
        self.assertEqual(remote_after, remote_before)

    def test_commit_review_does_not_include_unrelated_history(self) -> None:
        (self.repo / "example.txt").write_text("review current change\n")
        payload = self.payload(self.run_cli("preview", "--mode", "commit", "--review"))
        self.assertEqual(payload["review_evidence"], {})
        self.assertEqual(payload["unpublished_commits"], [])
        self.assertIn("review current change", payload["diff"])

    def test_clean_filter_credentials_are_blocked_before_commit(self) -> None:
        filter_script = self.root / "filter.py"
        filter_script.write_text('import sys\nsys.stdin.read()\nsys.stdout.write("AKIA" + "Z" * 16 + "\\n")\n')
        git(self.repo, "config", "filter.synthetic.clean", f"{sys.executable} {filter_script}")
        (self.repo / ".gitattributes").write_text("filtered.txt filter=synthetic\n")
        (self.repo / "filtered.txt").write_text("safe input\n")
        before = git(self.repo, "rev-parse", "HEAD").stdout
        result = self.run_cli("execute", "--mode", "commit", "--message", "must not commit filter output")
        self.assertEqual(result.returncode, 3, result.stdout)
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout, before)

    def test_preview_reports_current_change_without_writing_git_state(self) -> None:
        (self.repo / "example.txt").write_text("base\nupdated\n", encoding="utf-8")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli("preview", "--mode", "push")

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = json.loads(result.stdout)
        self.assertEqual(payload["status"], "ready")
        self.assertEqual(payload["mode"], "push")
        self.assertEqual(payload["source_branch"], "feature/test")
        self.assertEqual(payload["changed_paths"], ["example.txt"])
        self.assertIn("updated", payload["diff"])
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "status", "--short").stdout.strip(),
            "M example.txt",
        )

    def test_preview_preserves_trailing_space_in_repository_path(self) -> None:
        spaced_repo = self.root / "repo "
        self.repo.rename(spaced_repo)
        self.repo = spaced_repo

        result = self.run_cli("preview", "--mode", "push")

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "ready")
        self.assertEqual(payload["repo"], str(spaced_repo.resolve()))

    def test_preview_redacts_diff_when_sensitive_path_is_changed(self) -> None:
        (self.repo / ".env").write_text("API_TOKEN=old\n", encoding="utf-8")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "tracked fixture")
        (self.repo / ".env").write_text(
            "API_TOKEN=must-not-appear\n",
            encoding="utf-8",
        )

        result = self.run_cli("preview", "--mode", "commit")

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertTrue(payload["diff_redacted"])
        self.assertEqual(payload["diff"], "")
        self.assertNotIn("must-not-appear", result.stdout)

    def test_preview_reports_clean_unpublished_commit_without_network(self) -> None:
        git(
            self.repo,
            "push",
            "--set-upstream",
            "origin",
            "feature/test",
        )
        (self.repo / "example.txt").write_text(
            "base\nlocal commit\n",
            encoding="utf-8",
        )
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "existing local commit")

        result = self.run_cli("preview", "--mode", "push")

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["changed_paths"], [])
        self.assertEqual(payload["ahead_count"], 1)
        self.assertEqual(
            [commit["subject"] for commit in payload["unpublished_commits"]],
            ["existing local commit"],
        )

    def test_preview_limits_diff_and_summary_paths_to_explicit_scope(self) -> None:
        (self.repo / "other.txt").write_text("other base\n", encoding="utf-8")
        git(self.repo, "add", "other.txt")
        git(self.repo, "commit", "-m", "second tracked fixture")
        (self.repo / "example.txt").write_text(
            "base\nselected update\n",
            encoding="utf-8",
        )
        (self.repo / "other.txt").write_text(
            "unselected content\n",
            encoding="utf-8",
        )

        result = self.run_cli(
            "preview",
            "--mode",
            "commit",
            "--path",
            "example.txt",
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["changed_paths"], ["example.txt"])
        self.assertEqual(payload["remaining_changed_paths"], ["other.txt"])
        self.assertIn("selected update", payload["diff"])
        self.assertNotIn("unselected content", payload["diff"])

    def test_execute_push_commits_all_changes_and_sets_new_upstream(self) -> None:
        (self.repo / "example.txt").write_text("base\nupdated\n", encoding="utf-8")
        (self.repo / "new.txt").write_text("new\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "push",
            "--message",
            "update all files",
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "success")
        self.assertTrue(payload["commit"]["created"])
        self.assertEqual(payload["commit"]["subject"], "update all files")
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertEqual(payload["source_push"]["upstream"], "origin/feature/test")
        self.assertTrue(payload["worktree_clean"])
        self.assertEqual(git(self.repo, "status", "--short").stdout, "")
        self.assertTrue(self.remote_ref_exists("feature/test"))

        remote_example = run_command(
            [
                "git",
                "--git-dir",
                str(self.remote),
                "show",
                "refs/heads/feature/test:example.txt",
            ],
            cwd=self.root,
        ).stdout
        remote_new = run_command(
            [
                "git",
                "--git-dir",
                str(self.remote),
                "show",
                "refs/heads/feature/test:new.txt",
            ],
            cwd=self.root,
        ).stdout
        self.assertEqual(remote_example, "base\nupdated\n")
        self.assertEqual(remote_new, "new\n")

    def test_execute_commit_does_not_push(self) -> None:
        (self.repo / "example.txt").write_text("base\ncommitted\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "commit locally",
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "success")
        self.assertTrue(payload["commit"]["created"])
        self.assertIsNone(payload["source_push"])
        self.assertFalse(self.remote_ref_exists("feature/test"))

    def test_execute_push_publishes_existing_commit_from_clean_worktree(self) -> None:
        (self.repo / "example.txt").write_text("base\nlocal commit\n", encoding="utf-8")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "existing local commit")

        result = self.run_cli("execute", "--mode", "push")

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "success")
        self.assertFalse(payload["commit"]["created"])
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertTrue(self.remote_ref_exists("feature/test"))

    def test_execute_push_blocks_ambiguous_remote_before_staging(self) -> None:
        backup = self.root / "backup.git"
        run_command(["git", "init", "--bare", str(backup)], cwd=self.root)
        git(self.repo, "remote", "add", "backup", str(backup))
        (self.repo / "example.txt").write_text("base\nambiguous\n", encoding="utf-8")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "push",
            "--message",
            "must not commit",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertIn("Multiple remotes", payload["blocked_reasons"][0])
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "diff", "--cached", "--name-only").stdout,
            "",
        )

    def test_execute_push_honors_explicit_remote_over_existing_upstream(self) -> None:
        backup = self.root / "backup.git"
        run_command(["git", "init", "--bare", str(backup)], cwd=self.root)
        git(self.repo, "remote", "add", "backup", str(backup))
        git(
            self.repo,
            "push",
            "--set-upstream",
            "origin",
            "feature/test",
        )
        origin_before = run_command(
            [
                "git",
                "--git-dir",
                str(self.remote),
                "rev-parse",
                "refs/heads/feature/test",
            ],
            cwd=self.root,
        ).stdout.strip()
        (self.repo / "example.txt").write_text(
            "base\nexplicit remote\n",
            encoding="utf-8",
        )

        result = self.run_cli(
            "execute",
            "--mode",
            "push",
            "--remote",
            "backup",
            "--message",
            "push to selected remote",
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["source_push"]["remote"], "backup")
        self.assertEqual(
            payload["source_push"]["upstream"],
            "backup/feature/test",
        )
        self.assertTrue(self.remote_ref_exists("feature/test", backup))
        self.assertEqual(
            run_command(
                [
                    "git",
                    "--git-dir",
                    str(self.remote),
                    "rev-parse",
                    "refs/heads/feature/test",
                ],
                cwd=self.root,
            ).stdout.strip(),
            origin_before,
        )

    def test_execute_explicit_scope_blocks_pre_staged_outside_path(self) -> None:
        (self.repo / "example.txt").write_text("base\nselected\n", encoding="utf-8")
        (self.repo / "outside.txt").write_text("already staged\n", encoding="utf-8")
        git(self.repo, "add", "outside.txt")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--path",
            "example.txt",
            "--message",
            "selected file only",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertIn(
            "already staged outside",
            payload["blocked_reasons"][0],
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "diff", "--cached", "--name-only").stdout.strip(),
            "outside.txt",
        )

    def test_execute_blocks_sensitive_file_before_staging(self) -> None:
        (self.repo / ".env").write_text("API_TOKEN=secret\n", encoding="utf-8")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "must not commit secrets",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertIn("Sensitive path", payload["blocked_reasons"][0])
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "diff", "--cached", "--name-only").stdout,
            "",
        )

    def test_execute_blocks_renaming_sensitive_file_to_safe_name(self) -> None:
        (self.repo / ".env").write_text("API_TOKEN=fixture\n", encoding="utf-8")
        git(self.repo, "add", ".env")
        git(self.repo, "commit", "-m", "tracked sensitive fixture")
        git(self.repo, "mv", ".env", "config.txt")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "must not rename sensitive file",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertTrue(
            any(".env" in reason for reason in payload["blocked_reasons"])
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)

    def test_execute_blocks_detached_head_before_staging(self) -> None:
        git(self.repo, "checkout", "--detach")
        (self.repo / "example.txt").write_text("base\ndetached\n", encoding="utf-8")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "must not commit detached",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertTrue(
            any("Detached HEAD" in reason for reason in payload["blocked_reasons"])
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "diff", "--cached", "--name-only").stdout,
            "",
        )

    def test_execute_preserves_preexisting_unmerged_state(self) -> None:
        git(self.repo, "checkout", "-b", "develop")
        (self.repo / "example.txt").write_text("develop\n", encoding="utf-8")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "develop conflict")
        git(self.repo, "checkout", "feature/test")
        (self.repo / "example.txt").write_text("feature\n", encoding="utf-8")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "feature conflict")
        run_command(
            ["git", "merge", "develop"],
            cwd=self.repo,
            check=False,
        )
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "must not touch conflict",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertTrue(
            any("Unmerged paths" in reason for reason in payload["blocked_reasons"])
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertTrue(git_path_exists_for_test(self.repo, "MERGE_HEAD"))

    def test_execute_blocks_private_key_content_before_staging(self) -> None:
        key_type = "OPENSSH PRIVATE KEY"
        (self.repo / "notes.txt").write_text(
            f"-----BEGIN {key_type}-----\nnot-a-real-key\n",
            encoding="utf-8",
        )
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "commit",
            "--message",
            "must not commit credentials",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertIn(
            "High-confidence credential content",
            payload["blocked_reasons"][0],
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertEqual(
            git(self.repo, "diff", "--cached", "--name-only").stdout,
            "",
        )

    def test_execute_push_merge_blocks_partial_scope_before_writes(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("base\nselected\n", encoding="utf-8")
        (self.repo / "other.txt").write_text("must remain local\n", encoding="utf-8")
        before_head = git(self.repo, "rev-parse", "HEAD").stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--path",
            "example.txt",
            "--message",
            "selected change",
        )

        self.assertEqual(result.returncode, 2, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "blocked")
        self.assertIn(
            "requires a clean worktree",
            payload["blocked_reasons"][0],
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD").stdout.strip(), before_head)
        self.assertFalse(self.remote_ref_exists("feature/test"))

    def test_execute_push_merge_reports_hook_created_dirty_state_as_partial(
        self,
    ) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        post_commit = self.repo / ".git" / "hooks" / "post-commit"
        post_commit.write_text(
            "#!/bin/sh\n"
            'printf "created by hook\\n" > generated-by-hook.txt\n',
            encoding="utf-8",
        )
        post_commit.chmod(0o755)
        (self.repo / "example.txt").write_text("base\nfeature\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--message",
            "trigger post commit hook",
        )

        self.assertEqual(result.returncode, 3, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "partial")
        self.assertTrue(payload["commit"]["created"])
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertIsNone(payload["target_merge"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertFalse(payload["worktree_clean"])
        self.assertIn("clean worktree", payload["error"])
        self.assertNotEqual(
            run_command(
                [
                    "git",
                    "--git-dir",
                    str(self.remote),
                    "cat-file",
                    "-e",
                    "refs/heads/develop:generated-by-hook.txt",
                ],
                cwd=self.root,
                check=False,
            ).returncode,
            0,
        )

    def test_execute_push_merge_updates_target_and_restores_source(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        (self.repo / "example.txt").write_text("base\nfeature\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--message",
            "add feature",
        )

        self.assertEqual(result.returncode, 0, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "success")
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertTrue(payload["target_merge"]["merged"])
        self.assertTrue(payload["target_merge"]["pushed"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertTrue(payload["worktree_clean"])
        self.assertTrue(self.remote_ref_exists("feature/test"))
        self.assertTrue(self.remote_ref_exists("develop"))

        target_file = run_command(
            [
                "git",
                "--git-dir",
                str(self.remote),
                "show",
                "refs/heads/develop:example.txt",
            ],
            cwd=self.root,
        ).stdout
        self.assertEqual(target_file, "base\nfeature\n")

    def test_review_push_merge_stops_on_stale_untracked_target(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        git(
            self.repo,
            "update-ref",
            "-d",
            "refs/remotes/origin/develop",
        )

        external = self.root / "external"
        run_command(
            ["git", "clone", str(self.remote), str(external)],
            cwd=self.root,
        )
        git(external, "config", "user.name", "External Test")
        git(external, "config", "user.email", "external@example.test")
        git(external, "checkout", "develop")
        (external / "remote.txt").write_text("remote update\n", encoding="utf-8")
        git(external, "add", "remote.txt")
        git(external, "commit", "-m", "remote target update")
        git(external, "push", "origin", "develop")

        (self.repo / "example.txt").write_text("base\nfeature\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--message",
            "merge after target update",
            "--review",
        )

        self.assertEqual(result.returncode, 3, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "partial")
        self.assertFalse(payload["target_merge"]["merged"])
        self.assertFalse(payload["target_merge"]["pushed"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertEqual(git(self.repo, "show", "develop:example.txt").stdout, "base\n")
        # Fetched facts are now available for a fresh preview and successful retry.
        retry = self.run_cli("execute", "--mode", "push-merge", "--target", "develop")
        self.assertEqual(retry.returncode, 0, retry.stdout)
        self.assertEqual(git(self.repo, "show", "develop:remote.txt").stdout, "remote update\n")


    def test_execute_push_merge_aborts_conflict_and_restores_source(self) -> None:
        git(self.repo, "checkout", "-b", "develop")
        (self.repo / "example.txt").write_text("develop\n", encoding="utf-8")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-m", "develop change")
        git(self.repo, "push", "--set-upstream", "origin", "develop")
        git(self.repo, "checkout", "feature/test")
        (self.repo / "example.txt").write_text("feature\n", encoding="utf-8")

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--message",
            "feature change",
        )

        self.assertEqual(result.returncode, 3, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "partial")
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertFalse(payload["target_merge"]["merged"])
        self.assertTrue(payload["target_merge"]["merge_aborted"])
        self.assertEqual(payload["target_merge"]["conflicted_paths"], ["example.txt"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertFalse(git_path_exists_for_test(self.repo, "MERGE_HEAD"))

    def test_execute_push_merge_target_push_rejection_restores_source(self) -> None:
        git(self.repo, "branch", "develop")
        git(self.repo, "push", "origin", "develop")
        update_hook = self.remote / "hooks" / "update"
        update_hook.write_text(
            "#!/bin/sh\n"
            'if [ "$1" = "refs/heads/develop" ]; then\n'
            '  echo "develop push rejected for test" >&2\n'
            "  exit 1\n"
            "fi\n"
            "exit 0\n",
            encoding="utf-8",
        )
        update_hook.chmod(0o755)
        (self.repo / "example.txt").write_text("base\nfeature\n", encoding="utf-8")
        remote_target_before = run_command(
            [
                "git",
                "--git-dir",
                str(self.remote),
                "rev-parse",
                "refs/heads/develop",
            ],
            cwd=self.root,
        ).stdout.strip()

        result = self.run_cli(
            "execute",
            "--mode",
            "push-merge",
            "--target",
            "develop",
            "--message",
            "feature rejected on target",
        )

        self.assertEqual(result.returncode, 3, result.stderr)
        payload = self.payload(result)
        self.assertEqual(payload["status"], "partial")
        self.assertTrue(payload["source_push"]["pushed"])
        self.assertTrue(payload["target_merge"]["merged"])
        self.assertFalse(payload["target_merge"]["pushed"])
        self.assertTrue(payload["target_merge"]["restored_source"])
        self.assertEqual(payload["final_branch"], "feature/test")
        self.assertIn("develop push rejected for test", payload["error"])
        self.assertTrue(self.remote_ref_exists("feature/test"))
        self.assertEqual(
            run_command(
                [
                    "git",
                    "--git-dir",
                    str(self.remote),
                    "rev-parse",
                    "refs/heads/develop",
                ],
                cwd=self.root,
            ).stdout.strip(),
            remote_target_before,
        )
        self.assertNotEqual(
            git(self.repo, "rev-parse", "develop").stdout.strip(),
            remote_target_before,
        )


class GyGitSkillContractTests(unittest.TestCase):
    def test_skill_exposes_single_run_and_review_interfaces(self) -> None:
        skill_dir = SCRIPT.parent.parent
        skill = (skill_dir / "SKILL.md").read_text(encoding="utf-8")
        metadata = (skill_dir / "agents" / "openai.yaml").read_text(
            encoding="utf-8"
        )

        self.assertIn("name: gy-git", skill)
        self.assertIn("scripts/gy_git.py", skill)
        self.assertIn('display_name: "GY Git"', metadata)
        self.assertIn("allow_implicit_invocation: false", metadata)
        execution = skill_dir / "references" / "execution.md"
        review = skill_dir / "references" / "review.md"
        self.assertTrue(execution.is_file())
        self.assertTrue(review.is_file())
        for command in ("run", "preview", "execute"):
            result = run_command([sys.executable, str(SCRIPT), command, "--help"], cwd=skill_dir)
            self.assertIn("--remote", result.stdout)
        execute_help = run_command([sys.executable, str(SCRIPT), "execute", "--help"], cwd=skill_dir)
        self.assertIn("--expected-snapshot", execute_help.stdout)
        self.assertIn("--review", execute_help.stdout)



if __name__ == "__main__":
    unittest.main()
