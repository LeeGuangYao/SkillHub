#!/usr/bin/env python3
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from contextlib import contextmanager
from functools import wraps
from pathlib import Path
from typing import Any


MODES = ("commit", "push", "push-merge")
TIMINGS: dict[str, float] = {}
GIT_PROCESS_COUNT = 0


@contextmanager
def measure(name: str):
    started = time.perf_counter()
    try:
        yield
    finally:
        TIMINGS[name] = TIMINGS.get(name, 0.0) + (time.perf_counter() - started) * 1000


def timed(name: str):
    def decorate(function):
        @wraps(function)
        def measured(*args, **kwargs):
            with measure(name):
                return function(*args, **kwargs)
        return measured
    return decorate
IN_PROGRESS_PATHS = (
    "MERGE_HEAD",
    "CHERRY_PICK_HEAD",
    "REVERT_HEAD",
    "BISECT_LOG",
    "rebase-apply",
    "rebase-merge",
)
UNMERGED_CODES = {"DD", "AU", "UD", "UA", "DU", "AA", "UU"}
SENSITIVE_SUFFIXES = {".key", ".p12", ".pem", ".pfx"}
SENSITIVE_BASENAMES = {
    "credentials.json",
    "id_dsa",
    "id_ecdsa",
    "id_ed25519",
    "id_rsa",
}
SENSITIVE_CONTENT_PATTERNS = (
    re.compile(rb"-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----"),
    re.compile(rb"\bAKIA[0-9A-Z]{16}\b"),
)


class GitCommandError(RuntimeError):
    def __init__(self, args: tuple[str, ...], result: subprocess.CompletedProcess[str]):
        self.args_run = args
        self.result = result
        message = result.stderr.strip() or result.stdout.strip() or "Git command failed"
        super().__init__(message)


@timed("git")
def run_git(
    repo: Path,
    *args: str,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    global GIT_PROCESS_COUNT
    GIT_PROCESS_COUNT += 1
    result = subprocess.run(
        ["git", *args],
        cwd=repo,
        check=False,
        capture_output=True,
        text=True,
        errors="replace",
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_OPTIONAL_LOCKS": "0"},
    )
    if check and result.returncode != 0:
        raise GitCommandError(args, result)
    return result


def repository_root(repo_argument: str) -> Path:
    candidate = Path(repo_argument).expanduser().resolve()
    result = run_git(candidate, "rev-parse", "--show-toplevel")
    return Path(result.stdout.rstrip("\r\n")).resolve()


def status_entries(repo: Path) -> list[dict[str, str]]:
    raw = run_git(
        repo,
        "status",
        "--porcelain=v1",
        "-z",
        "--untracked-files=all",
    ).stdout
    parts = raw.split("\0")
    entries: list[dict[str, str]] = []
    index = 0

    while index < len(parts):
        item = parts[index]
        index += 1
        if not item:
            continue

        code = item[:2]
        path = item[3:]
        entry = {"code": code, "path": path}
        if code[0] in {"R", "C"} or code[1] in {"R", "C"}:
            if index < len(parts) and parts[index]:
                entry["original_path"] = parts[index]
            index += 1
        entries.append(entry)

    return entries


def git_path_exists(repo: Path, name: str) -> bool:
    path = run_git(repo, "rev-parse", "--git-path", name).stdout.strip()
    candidate = Path(path)
    if not candidate.is_absolute():
        candidate = repo / candidate
    return candidate.exists()


def optional_upstream(repo: Path) -> str | None:
    result = run_git(
        repo,
        "rev-parse",
        "--symbolic-full-name",
        "--abbrev-ref",
        "@{upstream}",
        check=False,
    )
    if result.returncode != 0:
        return None
    value = result.stdout.strip()
    return value or None


def commit_entries(
    repo: Path,
    revision: str,
    *,
    max_count: int | None,
) -> list[dict[str, str]]:
    result = run_git(
        repo,
        "log",
        *([f"--max-count={max_count}"] if max_count is not None else []),
        "--pretty=format:%H%x00%s%x00",
        revision,
        check=False,
    )
    if result.returncode != 0:
        return []

    parts = result.stdout.split("\0")
    commits: list[dict[str, str]] = []
    for index in range(0, len(parts) - 1, 2):
        sha = parts[index].strip()
        subject = parts[index + 1]
        if not sha:
            continue
        commits.append(
            {
                "sha": sha,
                "short_sha": sha[:7],
                "subject": subject,
            }
        )
    return commits


def local_ahead_count(repo: Path, upstream: str | None) -> int | None:
    if not upstream:
        return None
    result = run_git(
        repo,
        "rev-list",
        "--count",
        f"{upstream}..HEAD",
        check=False,
    )
    if result.returncode != 0:
        return None
    try:
        return int(result.stdout.strip())
    except ValueError:
        return None


def validate_target(repo: Path, target: str | None) -> str | None:
    if target is None:
        return "push-merge requires --target"
    result = run_git(repo, "check-ref-format", "--branch", target, check=False)
    if result.returncode != 0:
        return f"Invalid target branch: {target}"
    return None


def path_in_requested_scope(path: str, requested_paths: list[str]) -> bool:
    if not requested_paths:
        return True
    normalized = Path(path)
    for requested in requested_paths:
        requested_path = Path(requested)
        if normalized == requested_path or requested_path in normalized.parents:
            return True
    return False


def normalize_requested_paths(
    repo: Path,
    requested_paths: list[str],
) -> tuple[list[str], list[str]]:
    normalized: list[str] = []
    blocked_reasons: list[str] = []

    for requested in requested_paths:
        candidate = Path(requested).expanduser()
        if not candidate.is_absolute():
            candidate = repo / candidate
        candidate = candidate.resolve()
        try:
            relative = candidate.relative_to(repo)
        except ValueError:
            blocked_reasons.append(
                f"Requested path resolves outside the repository: {requested}"
            )
            continue
        value = str(relative) if relative.parts else "."
        if value not in normalized:
            normalized.append(value)

    return normalized, blocked_reasons


def sensitive_path_reason(path: str) -> str | None:
    candidate = Path(path)
    basename = candidate.name.lower()
    if basename == ".env" or (
        basename.startswith(".env.")
        and basename not in {".env.example", ".env.sample", ".env.template"}
    ):
        return f"Sensitive path is not allowed in direct mode: {path}"
    if basename in SENSITIVE_BASENAMES or candidate.suffix.lower() in SENSITIVE_SUFFIXES:
        return f"Sensitive path is not allowed in direct mode: {path}"
    if ".ssh" in {part.lower() for part in candidate.parts}:
        return f"Sensitive path is not allowed in direct mode: {path}"
    return None


def sensitive_content_reason(repo: Path, path: str) -> str | None:
    candidate = (repo / path).resolve()
    try:
        candidate.relative_to(repo)
    except ValueError:
        return f"Changed path resolves outside the repository: {path}"

    if not candidate.is_file():
        return None

    content = candidate.read_bytes()
    if any(pattern.search(content) for pattern in SENSITIVE_CONTENT_PATTERNS):
        return f"High-confidence credential content detected: {path}"
    return None


def sensitive_reasons(
    repo: Path,
    changed_paths: list[str],
    requested_paths: list[str],
) -> list[str]:
    reasons: list[str] = []
    for path in changed_paths:
        if not path_in_requested_scope(path, requested_paths):
            continue
        reason = sensitive_path_reason(path) or sensitive_content_reason(repo, path)
        if reason:
            reasons.append(reason)
    return reasons


def inspect_repository(
    repo: Path,
    *,
    mode: str,
    target: str | None,
    requested_paths: list[str] | None = None,
) -> dict[str, Any]:
    entries = status_entries(repo)
    source_branch = run_git(repo, "branch", "--show-current").stdout.strip()
    remotes = [
        value
        for value in run_git(repo, "remote").stdout.splitlines()
        if value.strip()
    ]
    upstream = optional_upstream(repo)
    blocked_reasons: list[str] = []

    if not source_branch:
        blocked_reasons.append("Detached HEAD is not supported")

    in_progress = [name for name in IN_PROGRESS_PATHS if git_path_exists(repo, name)]
    if in_progress:
        blocked_reasons.append(
            "Git operation in progress: " + ", ".join(in_progress)
        )

    unmerged_paths = [
        entry["path"] for entry in entries if entry["code"] in UNMERGED_CODES
    ]
    if unmerged_paths:
        blocked_reasons.append(
            "Unmerged paths: " + ", ".join(sorted(unmerged_paths))
        )

    if mode == "push-merge":
        target_error = validate_target(repo, target)
        if target_error:
            blocked_reasons.append(target_error)
        elif target == source_branch:
            blocked_reasons.append("Target branch must differ from source branch")

    changed_paths = sorted(
        {
            value
            for entry in entries
            for value in (entry["path"], entry.get("original_path"))
            if value
        }
    )
    credential_blocks = sensitive_reasons(
        repo,
        changed_paths,
        requested_paths or [],
    )
    blocked_reasons.extend(credential_blocks)
    return {
        "source_branch": source_branch,
        "entries": entries,
        "changed_paths": changed_paths,
        "remotes": remotes,
        "upstream": upstream,
        "blocked_reasons": blocked_reasons,
        "sensitive_content_blocked": bool(credential_blocks),
    }


@timed("git")
def git_bytes(repo: Path, *args: str, input_data: bytes | None = None) -> bytes:
    global GIT_PROCESS_COUNT
    GIT_PROCESS_COUNT += 1
    result = subprocess.run(["git", *args], cwd=repo, capture_output=True,
                            input=input_data,
                            env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_OPTIONAL_LOCKS": "0"})
    if result.returncode:
        raise ValueError("Required Git inspection failed: " + args[0])
    return result.stdout


def literal_paths(paths: list[str]) -> list[str]:
    return [":(literal)" + path for path in paths]


def config_values(repo: Path, key: str) -> list[str]:
    result = run_git(repo, "config", "--get-all", key, check=False)
    if result.returncode not in {0, 1}:
        raise GitCommandError(("config", "--get-all", key), result)
    return result.stdout.splitlines()


def resolve_push(repo: Path, branch: str, remotes: list[str], requested: str | None) -> tuple[str | None, str, list[str]]:
    configured_remotes = config_values(repo, f"branch.{branch}.remote")
    configured_refs = config_values(repo, f"branch.{branch}.merge")
    errors: list[str] = []
    if len(configured_remotes) > 1 or len(configured_refs) > 1:
        errors.append("Ambiguous upstream configuration")
    upstream_remote = configured_remotes[0] if configured_remotes else None
    remote = requested or upstream_remote or (remotes[0] if len(remotes) == 1 else None)
    if not remote:
        errors.append("Multiple remotes are configured; specify --remote" if remotes else "No Git remote is configured")
    elif remote not in remotes:
        errors.append(f"Remote does not exist: {remote}")
    ref = configured_refs[0] if configured_refs and (not requested or requested == upstream_remote) else f"refs/heads/{branch}"
    if not ref.startswith("refs/heads/") or run_git(repo, "check-ref-format", ref, check=False).returncode:
        errors.append("Upstream must identify exactly one branch ref")
    if remote and remote in remotes:
        urls = run_git(repo, "remote", "get-url", "--push", "--all", remote).stdout.splitlines()
        if len(urls) != 1:
            errors.append("Remote must have exactly one push destination")
    return remote, ref, errors


def ref_oid(repo: Path, ref: str) -> str | None:
    result = run_git(repo, "rev-parse", "--verify", ref, check=False)
    return result.stdout.strip() if result.returncode == 0 else None


def tracking_ref(repo: Path, remote: str | None, ref: str) -> str | None:
    if not remote:
        return None
    # Resolve custom fetch mappings; never split an upstream's display name.
    for mapping in config_values(repo, f"remote.{remote}.fetch"):
        source, sep, destination = mapping.lstrip("+").partition(":")
        if not sep or source.startswith("^"):
            continue
        if source == ref:
            return destination
        if source.count("*") == 1 and destination.count("*") == 1:
            prefix, suffix = source.split("*")
            if ref.startswith(prefix) and ref.endswith(suffix):
                middle = ref[len(prefix):len(ref) - len(suffix) if suffix else None]
                return destination.replace("*", middle)
    return None


def has_credential(content: bytes) -> bool:
    return any(pattern.search(content) for pattern in SENSITIVE_CONTENT_PATTERNS)


def push_history_revision(
    repo: Path, remote: str | None, source_ref: str, tip: str, *,
    target: str | None, offline: bool = False, reviewed_target_oid: str | None = None,
) -> str:
    tracking = tracking_ref(repo, remote, source_ref)
    base = ref_oid(repo, tracking) if tracking else None
    if not base and remote and target:
        target_ref = f"refs/heads/{target}"
        url = run_git(repo, "remote", "get-url", "--push", remote).stdout.rstrip("\r\n")
        if offline:
            tracking = tracking_ref(repo, remote, target_ref)
            if tracking and url == run_git(repo, "remote", "get-url", remote).stdout.rstrip("\r\n"):
                base = ref_oid(repo, tracking)
        else:
            # A new branch inherits published history only on the actual push destination.
            advertised = git_bytes(repo, "ls-remote", "--refs", "--", url, target_ref)
            for line in advertised.decode().splitlines():
                oid, _, ref = line.partition("\t")
                if ref == target_ref and re.fullmatch(r"(?:[0-9a-f]{40}|[0-9a-f]{64})", oid):
                    base = oid
                    break
            if reviewed_target_oid and base != reviewed_target_oid:
                raise ValueError("Target remote ref changed; fetch the target and obtain a new review snapshot")
            if base and not ref_oid(repo, f"{base}^{{commit}}"):
                # The target may have advanced since the last fetch. Leave local refs intact.
                git_bytes(repo, "fetch", "--no-tags", "--no-write-fetch-head", "--refmap=", "--", url, base)
    return f"{base}..{tip}" if base else tip


def batch_objects(repo: Path, oids: list[str]) -> list[tuple[str, str, bytes]]:
    """Read unique objects in one process, preserving binary object boundaries."""
    if not oids:
        return []
    unique = list(dict.fromkeys(oids))
    raw = git_bytes(repo, "cat-file", "--batch", input_data=("\n".join(unique) + "\n").encode())
    result = []
    offset = 0
    for expected in unique:
        end = raw.find(b"\n", offset)
        header = raw[offset:end].split()
        if end < 0 or len(header) != 3 or header[0].decode() != expected:
            raise ValueError("Cannot complete credential inspection of missing or invalid Git objects")
        size = int(header[2])
        offset = end + 1
        content = raw[offset:offset + size]
        if len(content) != size or raw[offset + size:offset + size + 1] != b"\n":
            raise ValueError("Incomplete Git object inspection")
        result.append((expected, header[1].decode(), content))
        offset += size + 1
    return result


@timed("scan_history")
def scan_history(repo: Path, revision: str) -> list[str]:
    reasons: list[str] = []
    commits = git_bytes(repo, "rev-list", revision, "--").decode().splitlines()
    if not commits:
        return []
    if run_git(repo, "rev-parse", "--is-shallow-repository").stdout.strip() == "true":
        shallow_path = Path(run_git(repo, "rev-parse", "--git-path", "shallow").stdout.rstrip("\r\n"))
        if not shallow_path.is_absolute():
            shallow_path = repo / shallow_path
        if set(commits) & set(shallow_path.read_text().splitlines()):
            return ["Cannot complete pending history inspection across a shallow boundary"]
    # Subtract the published baseline's reachable objects, not just final-tree paths.
    # Every pending commit remains in this range, including additions later deleted.
    objects = git_bytes(repo, "rev-list", "--objects", "--no-object-names", revision, "--").decode().splitlines()
    for oid, kind, content in batch_objects(repo, objects):
        if kind in {"blob", "commit"} and has_credential(content):
            reasons.append("High-confidence credential content detected in pending " + ("commit metadata" if kind == "commit" else "history object") + ": " + oid)
    # Combined merge diffs show resolutions differing from all parents. Side-branch
    # introductions are checked in their own pending commits; published inheritance
    # is not reported again merely because another merge parent lacked that path.
    raw = git_bytes(repo, "diff-tree", "--stdin", "--root", "-r", "-c", "--raw", "-z",
                    "--no-commit-id", "--find-renames", "--diff-filter=ACMRT",
                    input_data=("\n".join(commits) + "\n").encode())
    fields = iter(raw.split(b"\0"))
    for header in fields:
        if not header:
            continue
        metadata = header.split()
        if not header.startswith(b":") or not metadata:
            raise ValueError("Cannot parse pending history paths")
        parent_count = len(header) - len(header.lstrip(b":"))
        status = metadata[-1].decode()
        path = os.fsdecode(next(fields))
        paths = [path]
        if parent_count == 1 and status.startswith(("R", "C")):
            paths.append(os.fsdecode(next(fields)))
        for changed_path in paths:
            reason = sensitive_path_reason(changed_path)
            if reason:
                reasons.append(reason + " (pending history)")
        if b"160000" in header.replace(b":", b"").split()[:parent_count + 1]:
            reasons.append("Cannot complete credential inspection of submodule history: " + paths[-1])
    return sorted(set(reasons))


@timed("scan_index")
def scan_index(repo: Path, selected_paths: list[str]) -> list[str]:
    reasons: list[str] = []
    blobs: dict[str, list[str]] = {}
    for record in git_bytes(repo, "ls-files", "--stage", "-z").split(b"\0"):
        if not record:
            continue
        metadata, raw_path = record.split(b"\t", 1)
        path = os.fsdecode(raw_path)
        if path not in selected_paths:
            continue
        mode, oid, stage = metadata.decode().split()
        if mode == "160000":
            reasons.append("Cannot complete credential inspection of submodule: " + path)
        elif oid != "0" * len(oid):
            blobs.setdefault(oid, []).append(path)
    for oid, kind, content in batch_objects(repo, list(blobs)):
        if has_credential(content):
            reasons.append("High-confidence credential content detected in index: " + ", ".join(blobs[oid]))
    return reasons


@timed("snapshot")
def snapshot(repo: Path, args: argparse.Namespace, state: dict[str, Any], paths: list[str], *, staging: bool = False) -> str:
    digest = hashlib.sha256()
    def include(value: bytes) -> None:
        digest.update(len(value).to_bytes(8, "big"))
        digest.update(value)
    include(json.dumps([str(repo), args.mode, args.target, paths, args.remote,
                        bool(getattr(args, "review", False)),
                        state["source_branch"], state["resolved_remote"], state["source_ref"],
                        state["push_revision"]]).encode())
    include((ref_oid(repo, "HEAD") or "unborn HEAD").encode())
    include(run_git(repo, "symbolic-ref", "-q", "HEAD", check=False).stdout.encode())
    relevant_refs = {f"refs/heads/{state['source_branch']}"}
    source_tracking = tracking_ref(repo, state["resolved_remote"], state["source_ref"])
    if source_tracking:
        relevant_refs.add(source_tracking)
    if args.target:
        relevant_refs.add(f"refs/heads/{args.target}")
        if state["resolved_remote"]:
            relevant_refs.add(f"refs/remotes/{state['resolved_remote']}/{args.target}")
    for ref in sorted(relevant_refs):
        include(json.dumps([ref, ref_oid(repo, ref)]).encode())
    # Ignore unrelated UI/cache configuration, but bind settings affecting identity,
    # staging, hooks, merge, transport and the selected branches/remotes.
    prefixes = ("core.", "user.", "commit.", "merge.", "filter.", "credential.", "url.", "push.",
                f"branch.{state['source_branch']}.".lower(), f"branch.{args.target}.".lower(),
                f"remote.{state['resolved_remote']}.".lower())
    for record in git_bytes(repo, "config", "--null", "--list").split(b"\0"):
        if record.split(b"\n", 1)[0].decode(errors="replace").lower().startswith(prefixes):
            include(record)
    index = git_bytes(repo, "ls-files", "--stage", "-z")
    if not staging:
        include(index)
    else:
        # git add may change only the selected entries. In particular, an
        # already-dirty outside file must not be staged by a concurrent process.
        selected = set(state["selected_paths"])
        for record in index.split(b"\0"):
            if record and os.fsdecode(record.split(b"\t", 1)[1]) not in selected:
                include(record)
    entries = status_entries(repo)
    if not staging:
        include(json.dumps(entries, sort_keys=True).encode())
    changed = {value for entry in entries for value in (entry["path"], entry.get("original_path")) if value}
    if staging:
        # A staged intermediate version can be cancelled by adding the original
        # worktree content. Keep inspecting the original paths when status shrinks;
        # any genuinely new path still expands this set and invalidates the check.
        changed.update(state["changed_paths"])
    for path in sorted(changed):
        include(os.fsencode(path))
        candidate = repo / path
        if candidate.is_symlink():
            include(b"symlink:" + os.fsencode(os.readlink(candidate)))
        elif candidate.is_file():
            include(str(candidate.stat().st_mode).encode())
            include(candidate.read_bytes())
        elif candidate.exists():
            raise ValueError("Cannot snapshot non-file path: " + path)
        else:
            include(b"missing")
    return digest.hexdigest()


@timed("preflight")
def preflight(repo: Path, args: argparse.Namespace) -> tuple[dict[str, Any], list[str]]:
    paths, errors = normalize_requested_paths(repo, args.path)
    state = inspect_repository(repo, mode=args.mode, target=args.target, requested_paths=paths)
    state["blocked_reasons"].extend(errors)
    state["selected_paths"] = [p for p in state["changed_paths"] if path_in_requested_scope(p, paths)]
    state["remaining_paths"] = [p for p in state["changed_paths"] if not path_in_requested_scope(p, paths)]
    if paths:
        outside = {p for entry in state["entries"] for p in (entry["path"], entry.get("original_path"))
                   if p and entry["code"][0] not in {" ", "?"} and not path_in_requested_scope(p, paths)}
        if outside:
            state["blocked_reasons"].append("Changes are already staged outside the requested path scope: " + ", ".join(sorted(outside)))
        if args.mode == "push-merge" and state["remaining_paths"]:
            state["blocked_reasons"].append("push-merge requires a clean worktree after the selected commit; changed paths remain outside the requested scope")
    state["head_oid"] = ref_oid(repo, "HEAD")
    if not state["head_oid"] and not state["selected_paths"]:
        state["blocked_reasons"].append("No commits or selected changes exist; add files before the initial commit")
    state["resolved_remote"] = None
    state["source_ref"] = f"refs/heads/{state['source_branch']}"
    state["push_revision"] = "HEAD..HEAD" if args.mode == "commit" else "HEAD"
    state["target_tracking_oid"] = None
    state["merge_scan_target"] = None
    state["target_local_oid"] = ref_oid(repo, f"refs/heads/{args.target}") if args.target else None
    if args.mode in {"push", "push-merge"} and state["source_branch"]:
        remote, ref, remote_errors = resolve_push(repo, state["source_branch"], state["remotes"], args.remote)
        state["resolved_remote"], state["source_ref"] = remote, ref
        state["blocked_reasons"].extend(remote_errors)
        if args.mode == "push-merge" and args.target:
            state["target_tracking_oid"] = ref_oid(repo, f"refs/remotes/{remote}/{args.target}")
            # Review can exclude only a target baseline available at preview.
            if not args.review or state["target_tracking_oid"]:
                state["merge_scan_target"] = args.target
        if state["head_oid"] and not remote_errors:
            state["push_revision"] = push_history_revision(
                repo, remote, ref, "HEAD", target=state["merge_scan_target"],
                offline=args.command == "preview" or bool(state["blocked_reasons"]),
                reviewed_target_oid=state["target_tracking_oid"] if args.review else None,
            )
    if not state["head_oid"]:
        state["push_revision"] = None
    before_snapshot = snapshot(repo, args, state, paths)
    credential_blocks: list[str] = []
    state["full_diff"] = ""
    state["untracked_files"] = []
    if not errors:
        for cached in (True, False):
            diff = git_bytes(repo, "diff", *( ["--cached"] if cached else []), "--no-ext-diff", "--no-textconv", "--unified=3", "--", *literal_paths(paths))
            if has_credential(diff):
                credential_blocks.append("High-confidence credential content detected in diff (including removed content)")
            if args.command == "preview":
                state["full_diff"] += diff.decode("utf-8", errors="replace")
        for entry in state["entries"]:
            path = entry["path"]
            if entry["code"] != "??" or not path_in_requested_scope(path, paths):
                continue
            file = repo / path
            content = os.fsencode(os.readlink(file)) if file.is_symlink() else file.read_bytes()
            binary = b"\0" in content
            try:
                rendered = content.decode("utf-8")
            except UnicodeDecodeError:
                binary, rendered = True, ""
            if args.command == "preview":
                state["untracked_files"].append({"path": path, "binary": binary, "bytes": len(content), "content": "" if binary else rendered})
        credential_blocks.extend(scan_index(repo, state["selected_paths"]))
    if args.mode in {"push", "push-merge"} and not errors:
        if state["push_revision"]:
            credential_blocks.extend(scan_history(repo, state["push_revision"]))
        if args.mode == "push-merge" and args.target and local_branch_exists(repo, args.target):
            target_base = state["target_tracking_oid"]
            credential_blocks.extend(scan_history(repo, f"{target_base}..refs/heads/{args.target}" if target_base else f"refs/heads/{args.target}"))
    state["blocked_reasons"].extend(credential_blocks)
    state["sensitive_content_blocked"] |= bool(credential_blocks)
    state["snapshot"] = snapshot(repo, args, state, paths)
    if state["snapshot"] != before_snapshot:
        state["blocked_reasons"].append("Repository changed during inspection; obtain a fresh preview")
    return state, paths


def target_review_evidence(repo: Path, args: argparse.Namespace, state: dict[str, Any]) -> dict[str, Any]:
    local_ref = f"refs/heads/{args.target}"
    tracking = f"refs/remotes/{state['resolved_remote']}/{args.target}"
    local_oid, tracking_oid = state["target_local_oid"], state["target_tracking_oid"]
    evidence: dict[str, Any] = {
        "merge_evidence_available": False,
        "target_local_ref": local_ref, "target_local_oid": local_oid,
        "target_tracking_ref": tracking, "target_tracking_oid": tracking_oid,
        "target_unpublished_commits_diff": "",
    }
    def commits_diff(revision: str) -> str:
        return git_bytes(repo, "log", "--format=fuller", "--patch", "--root", "--no-ext-diff", "--no-textconv", revision).decode("utf-8", errors="replace")
    if local_oid and tracking_oid:
        evidence["target_unpublished_commits_diff"] = commits_diff(f"{tracking_oid}..{local_oid}")
    if not state["head_oid"] or not (local_oid or tracking_oid):
        evidence["merge_evidence_reason"] = "Source or target commit is not available locally"
        return evidence
    effective_ref, effective_oid = (local_ref, local_oid) if local_oid else (tracking, tracking_oid)
    if local_oid and tracking_oid and local_oid != tracking_oid:
        local_is_ancestor = run_git(repo, "merge-base", "--is-ancestor", local_oid, tracking_oid, check=False)
        tracking_is_ancestor = run_git(repo, "merge-base", "--is-ancestor", tracking_oid, local_oid, check=False)
        if local_is_ancestor.returncode not in {0, 1} or tracking_is_ancestor.returncode not in {0, 1}:
            raise ValueError("Cannot inspect target fast-forward ancestry")
        if local_is_ancestor.returncode == 0:
            effective_ref, effective_oid = tracking, tracking_oid
        elif tracking_is_ancestor.returncode != 0:
            evidence["merge_evidence_reason"] = "Local and tracking target diverge; no fast-forward target can be selected"
            return evidence
    evidence["target_ref"] = effective_ref
    evidence["effective_target_oid"] = effective_oid
    bases = run_git(repo, "merge-base", "--all", state["head_oid"], effective_oid, check=False)
    if bases.returncode not in {0, 1}:
        raise GitCommandError(("merge-base", "--all", state["head_oid"], effective_oid), bases)
    base_oids = bases.stdout.splitlines()
    if len(base_oids) != 1:
        evidence["merge_evidence_reason"] = "A unique source/target merge base is not available locally"
        return evidence
    base = base_oids[0]
    evidence["merge_base_oid"] = base
    evidence["merge_diff"] = git_bytes(repo, "diff", "--no-ext-diff", "--no-textconv", base, state["head_oid"]).decode("utf-8", errors="replace")
    evidence["target_diff"] = git_bytes(repo, "diff", "--no-ext-diff", "--no-textconv", base, effective_oid).decode("utf-8", errors="replace")
    evidence["target_commits_diff"] = commits_diff(f"{base}..{effective_oid}")
    if local_oid and not tracking_oid:
        evidence["target_unpublished_commits_diff"] = commits_diff(f"{base}..{local_oid}")
    evidence["merge_evidence_available"] = True
    return evidence


def build_preview(args: argparse.Namespace) -> dict[str, Any]:
    started = time.perf_counter()
    repo = repository_root(args.repo)
    state, paths = preflight(repo, args)
    redacted = state["sensitive_content_blocked"]
    limit = None if args.review else max(args.max_diff_chars, 0)
    full_diff = "" if redacted else state["full_diff"]
    unpublished = commit_entries(repo, state["push_revision"], max_count=None if args.review else 20) if state["push_revision"] else []
    ahead = int(git_bytes(repo, "rev-list", "--count", state["push_revision"]).strip()) if state["push_revision"] else 0
    untracked = []
    remaining = None if limit is None else max(0, limit - len(full_diff[:limit]))
    for item in state["untracked_files"]:
        content = "" if redacted else item["content"]
        untracked.append({**item, "content": content[:remaining], "truncated": remaining is not None and len(content) > remaining, "redacted": redacted})
        if remaining is not None:
            remaining -= len(content[:remaining])
    evidence: dict[str, Any] = {}
    if args.review and not redacted and args.mode != "commit":
        evidence["push_revision"] = state["push_revision"]
        evidence["commits_diff"] = git_bytes(repo, "log", "--format=fuller", "--patch", "--root", "--no-ext-diff", "--no-textconv", state["push_revision"]).decode("utf-8", errors="replace") if state["push_revision"] else ""
        if args.mode == "push-merge" and args.target:
            evidence.update(target_review_evidence(repo, args, state))
        if has_credential(json.dumps(evidence).encode()):
            evidence = {}
            redacted = True
            full_diff = ""
            untracked = [{**item, "content": "", "redacted": True} for item in untracked]
            state["blocked_reasons"].append("High-confidence credential content detected in review evidence")
    # Commit subjects are output too; do not echo detected credential material.
    recent = commit_entries(repo, "HEAD", max_count=5)
    if has_credential(json.dumps([recent, unpublished]).encode()):
        state["blocked_reasons"].append("High-confidence credential content detected in commit metadata")
        recent, unpublished = [], []
    return {
        "status": "blocked" if state["blocked_reasons"] else "ready",
        "review": args.review, "mode": args.mode, "repo": str(repo), "source_branch": state["source_branch"] or None,
        "target_branch": args.target, "changed_paths": state["selected_paths"],
        "remaining_changed_paths": state["remaining_paths"], "changes": state["entries"],
        "remotes": state["remotes"], "upstream": state["upstream"],
        "resolved_remote": state["resolved_remote"], "source_ref": state["source_ref"],
        "snapshot": state["snapshot"], "target_local_oid": state["target_local_oid"],
        "target_tracking_oid": state["target_tracking_oid"], "ahead_count": ahead, "unpublished_commits": unpublished,
        "unpublished_commits_truncated": ahead > len(unpublished), "recent_commits": recent,
        "diff": full_diff[:limit], "diff_redacted": redacted,
        "diff_truncated": limit is not None and len(full_diff) > limit,
        "untracked_files": untracked, "review_evidence": evidence,
        "blocked_reasons": state["blocked_reasons"],
        "timings_ms": {"preview": round((time.perf_counter() - started) * 1000, 3)},
    }


def current_commit(repo: Path, *, created: bool) -> dict[str, Any]:
    raw = run_git(repo, "log", "-1", "--pretty=format:%H%x00%s").stdout
    sha, subject = raw.split("\0", 1)
    return {
        "created": created,
        "sha": sha,
        "short_sha": sha[:7],
        "subject": subject,
    }


def has_staged_changes(repo: Path) -> bool:
    result = run_git(repo, "diff", "--cached", "--quiet", check=False)
    if result.returncode not in {0, 1}:
        raise GitCommandError(("diff", "--cached", "--quiet"), result)
    return result.returncode == 1


def stage_changes(repo: Path, paths: list[str]) -> None:
    if paths:
        run_git(repo, "add", "-A", "--", *literal_paths(paths))
        return
    run_git(repo, "add", "-A")


def push_source(
    repo: Path,
    *,
    upstream: str | None,
    remote: str,
    override_upstream: bool = False,
    destination_ref: str | None = None,
    merge_target: str | None = None,
    reviewed_target_oid: str | None = None,
) -> dict[str, Any]:
    branch = run_git(repo, "branch", "--show-current").stdout.strip()
    selected_remote, ref, errors = resolve_push(repo, branch, run_git(repo, "remote").stdout.splitlines(), remote)
    if errors:
        raise ValueError("; ".join(errors))
    ref = destination_ref or ref
    publish_oid = ref_oid(repo, f"refs/heads/{branch}")
    if not publish_oid:
        raise ValueError("Source branch has no commit to push")
    revision = push_history_revision(repo, selected_remote, ref, publish_oid, target=merge_target,
                                     reviewed_target_oid=reviewed_target_oid)
    reasons = scan_history(repo, revision)
    if reasons:
        raise ValueError("; ".join(reasons))
    if ref_oid(repo, f"refs/heads/{branch}") != publish_oid:
        raise ValueError("Source ref changed during credential inspection; retry before pushing")
    result = run_git(repo, "-c", f"remote.{remote}.mirror=false", "-c", "push.followTags=false",
                     "push", "--no-force", "--no-follow-tags", "--recurse-submodules=no",
                     "--", remote, f"{publish_oid}:{ref}")
    # Record the irreversible network result before any fallible local work.
    pushed: dict[str, Any] = {
        "pushed": True, "oid": publish_oid, "local_ref_matches_pushed_oid": None,
        "remote": remote, "upstream": None, "refspec": f"{publish_oid}:{ref}",
        "output": (result.stdout + result.stderr).strip(),
    }
    try:
        # An OID refspec pins inspected objects even if a pre-push hook moves HEAD.
        pushed["local_ref_matches_pushed_oid"] = (
            ref_oid(repo, f"refs/heads/{branch}") == publish_oid
            and run_git(repo, "branch", "--show-current").stdout.strip() == branch
        )
        run_git(repo, "config", f"branch.{branch}.remote", remote)
        run_git(repo, "config", f"branch.{branch}.merge", ref)
        pushed["upstream"] = optional_upstream(repo)
    except (GitCommandError, OSError, ValueError) as error:
        pushed["post_push_error"] = "Push succeeded, but local post-push configuration or verification failed: " + str(error)
        if isinstance(error, GitCommandError):
            pushed["failed_command"] = ["git", *error.args_run]
    return pushed


def local_branch_exists(repo: Path, branch: str) -> bool:
    result = run_git(
        repo,
        "show-ref",
        "--verify",
        "--quiet",
        f"refs/heads/{branch}",
        check=False,
    )
    return result.returncode == 0


def remote_tracking_branch_exists(repo: Path, remote: str, branch: str) -> bool:
    result = run_git(
        repo,
        "show-ref",
        "--verify",
        "--quiet",
        f"refs/remotes/{remote}/{branch}",
        check=False,
    )
    return result.returncode == 0


@timed("restore_source")
def restore_source(repo: Path, source_branch: str) -> tuple[bool, str | None]:
    current = run_git(repo, "branch", "--show-current", check=False).stdout.strip()
    if current == source_branch:
        return True, None
    result = run_git(repo, "switch", source_branch, check=False)
    if result.returncode == 0:
        return True, None
    return False, result.stderr.strip() or result.stdout.strip()


def merge_and_push_target(
    repo: Path,
    *,
    source_branch: str,
    target_branch: str,
    remote: str,
    expected_target_oid: str | None,
    review: bool = False,
    source_oid: str | None = None,
) -> tuple[dict[str, Any], str | None]:
    target_result: dict[str, Any] = {
        "target_branch": target_branch,
        "merged": False,
        "pushed": False,
        "merge_aborted": False,
        "conflicted_paths": [],
        "restored_source": False,
        "output": [],
    }

    try:
        source_oid = source_oid or ref_oid(repo, f"refs/heads/{source_branch}")
        if ref_oid(repo, f"refs/heads/{source_branch}") != source_oid:
            raise ValueError("Source branch changed after push; inspect the unpublished source before merging")
        tracking = f"refs/remotes/{remote}/{target_branch}"
        with measure("target_fetch"):
            fetch = run_git(repo, "fetch", "--no-tags", "--", remote,
                            f"refs/heads/{target_branch}:{tracking}")
        target_result["output"].append((fetch.stdout + fetch.stderr).strip())
        if review and ref_oid(repo, tracking) != expected_target_oid:
            raise ValueError("Target remote ref changed or was unknown at preview; review the fetched target and obtain a new snapshot")
        if not local_branch_exists(repo, target_branch):
            switch = run_git(repo, "switch", "--track", "-c", target_branch, tracking)
        else:
            switch = run_git(repo, "switch", target_branch)
        target_result["output"].append((switch.stdout + switch.stderr).strip())
        with measure("target_update"):
            fast_forward = run_git(repo, "merge", "--ff-only", tracking)
        target_result["output"].append((fast_forward.stdout + fast_forward.stderr).strip())

        with measure("merge"):
            if ref_oid(repo, f"refs/heads/{source_branch}") != source_oid:
                raise ValueError("Source branch changed after push; inspect the unpublished source before merging")
            merge = run_git(repo, "merge", "--no-edit", source_oid, check=False)
        target_result["output"].append((merge.stdout + merge.stderr).strip())
        if merge.returncode != 0:
            conflicted_paths = [
                value
                for value in run_git(
                    repo,
                    "diff",
                    "--name-only",
                    "--diff-filter=U",
                    check=False,
                ).stdout.splitlines()
                if value
            ]
            target_result["conflicted_paths"] = sorted(conflicted_paths)
            if git_path_exists(repo, "MERGE_HEAD"):
                abort = run_git(repo, "merge", "--abort", check=False)
                target_result["merge_aborted"] = abort.returncode == 0
                target_result["output"].append(
                    (abort.stdout + abort.stderr).strip()
                )
            restored, restore_error = restore_source(repo, source_branch)
            target_result["restored_source"] = restored
            if restore_error:
                target_result["output"].append(restore_error)
            return (
                target_result,
                merge.stderr.strip()
                or merge.stdout.strip()
                or "Merge failed",
            )

        target_result["merged"] = True
        if run_git(repo, "branch", "--show-current").stdout.strip() != target_branch:
            raise ValueError("A merge hook changed the current branch; inspect repository before target push")
        if status_entries(repo):
            raise ValueError("A merge hook or concurrent process left changes; target push requires a clean worktree")
        with measure("target_push"):
            push = push_source(
                repo, upstream=optional_upstream(repo), remote=remote,
                destination_ref=f"refs/heads/{target_branch}",
            )
        target_result["pushed"] = True
        target_result["oid"] = push["oid"]
        target_result["refspec"] = push["refspec"]
        target_result["local_ref_matches_pushed_oid"] = push["local_ref_matches_pushed_oid"]
        target_result["upstream"] = push["upstream"]
        target_result["output"].append(push["output"])
        if push.get("post_push_error"):
            target_result["post_push_error"] = push["post_push_error"]
            target_result["failed_command"] = push.get("failed_command")
            raise ValueError(push["post_push_error"])
        if not push["local_ref_matches_pushed_oid"]:
            raise ValueError("Target was pushed, but a hook or concurrent process changed the local target; local and published OIDs differ")

        restored, restore_error = restore_source(repo, source_branch)
        target_result["restored_source"] = restored
        if restore_error:
            target_result["output"].append(restore_error)
            return target_result, restore_error
        return target_result, None
    except (GitCommandError, ValueError) as error:
        restored, restore_error = restore_source(repo, source_branch)
        target_result["restored_source"] = restored
        if restore_error:
            target_result["output"].append(restore_error)
        return target_result, str(error)


def automatic_message(paths: list[str]) -> str:
    if len(paths) == 1:
        return "更新 " + paths[0]
    shown = "、".join(paths[:3])
    return f"更新 {len(paths)} 个文件：{shown}" + (" 等" if len(paths) > 3 else "")


def execute_workflow(args: argparse.Namespace) -> tuple[dict[str, Any], int]:
    repo = repository_root(args.repo)
    state, requested_paths = preflight(repo, args)
    blocked_reasons = list(state["blocked_reasons"])
    selected = state["selected_paths"]
    ordinary = args.command == "run"
    if not ordinary:
        if not args.expected_snapshot:
            blocked_reasons.append("--expected-snapshot from preview is required")
        elif args.expected_snapshot != state["snapshot"]:
            blocked_reasons.append("Repository or operation changed since preview; obtain a new snapshot before writing")
    message = (args.message or "").strip()
    if selected and not message:
        if ordinary:
            message = automatic_message(selected)
        else:
            blocked_reasons.append("A non-empty --message is required for current changes")
    if message and has_credential(message.encode()):
        blocked_reasons.append("High-confidence credential content detected in commit message")
    payload: dict[str, Any] = {
        "status": "blocked", "mode": args.mode, "review": args.review,
        "repo": str(repo), "source_branch": state["source_branch"] or None,
        "target_branch": args.target, "changed_paths": selected,
        "remaining_changed_paths": state["remaining_paths"],
        "blocked_reasons": blocked_reasons,
    }
    if blocked_reasons:
        return payload, 2
    payload.update(commit=None, source_push=None, target_merge=None)
    created = False
    try:
        # Verify both the logical index and the current change set immediately
        # before staging. Then allow only the intentional index transition.
        if snapshot(repo, args, state, requested_paths) != state["snapshot"]:
            raise ValueError("Repository changed after inspection; nothing was staged")
        before_stage = snapshot(repo, args, state, requested_paths, staging=True)
        with measure("stage"):
            stage_changes(repo, requested_paths)
            if snapshot(repo, args, state, requested_paths, staging=True) != before_stage:
                raise ValueError("Repository changed while staging; inspect staged changes before retrying")
            cached_paths = {os.fsdecode(path) for path in git_bytes(
                repo, "diff", "--cached", "--name-only", "--no-renames", "-z", "--"
            ).split(b"\0") if path}
            if cached_paths - set(selected):
                raise ValueError("Staged changes extend outside the inspected selection; inspect staged changes before retrying")
            staged_reasons = scan_index(repo, selected)
            if staged_reasons:
                raise ValueError("; ".join(staged_reasons))
        if has_staged_changes(repo):
            with measure("commit"):
                run_git(repo, "commit", "-m", message)
                created = True
            # Hooks can alter the commit/index after the initial security check.
            actual_head = ref_oid(repo, "HEAD")
            history = f"{state['head_oid']}..{actual_head}" if state["head_oid"] else actual_head
            post_commit_reasons = scan_history(repo, history)
            if post_commit_reasons:
                raise ValueError("; ".join(post_commit_reasons))
        payload["commit"] = current_commit(repo, created=created)
        if run_git(repo, "branch", "--show-current").stdout.strip() != state["source_branch"]:
            raise ValueError("Source branch changed during commit; inspect repository before pushing")
        if args.mode in {"push", "push-merge"}:
            with measure("push_source"):
                payload["source_push"] = push_source(repo, upstream=state["upstream"],
                    remote=state["resolved_remote"] or "", destination_ref=state["source_ref"],
                    merge_target=state["merge_scan_target"],
                    reviewed_target_oid=state["target_tracking_oid"] if args.review else None)
            if payload["source_push"].get("post_push_error"):
                raise ValueError(payload["source_push"]["post_push_error"])
            if not payload["source_push"]["local_ref_matches_pushed_oid"]:
                raise ValueError("Source was pushed, but a hook or concurrent process changed the local source; inspect unpublished changes before continuing")
        if args.mode == "push-merge":
            remaining = status_entries(repo)
            if remaining:
                payload["remaining_changes"] = remaining
                raise ValueError("A Git hook or concurrent process left changes; push-merge requires a clean worktree before switching to the target branch")
            with measure("merge_target"):
                target_result, error = merge_and_push_target(repo,
                    source_branch=state["source_branch"], target_branch=args.target,
                    remote=state["resolved_remote"] or "",
                    expected_target_oid=state["target_tracking_oid"], review=args.review,
                    source_oid=payload["source_push"]["oid"])
            payload["target_merge"] = target_result
            if error:
                raise ValueError(error)
        payload["status"] = "success"
        return payload, 0
    except (GitCommandError, ValueError, OSError) as error:
        payload.update(status="partial", error=str(error),
                       failed_command=["git", *error.args_run] if isinstance(error, GitCommandError) else None)
        if created and payload["commit"] is None:
            payload["commit"] = current_commit(repo, created=True)
        return payload, 3
    finally:
        payload["final_branch"] = run_git(repo, "branch", "--show-current", check=False).stdout.strip() or None
        payload["worktree_clean"] = not status_entries(repo)


def parser() -> argparse.ArgumentParser:
    root = argparse.ArgumentParser(description="Deterministic GY Git workflow")
    commands = root.add_subparsers(dest="command", required=True)

    preview = commands.add_parser("preview", help="Inspect Git state without writes")
    preview.add_argument("--mode", choices=MODES, required=True)
    preview.add_argument("--target")
    preview.add_argument("--remote")
    preview.add_argument("--review", action="store_true")
    preview.add_argument("--path", action="append", default=[])
    preview.add_argument("--repo", default=".")
    preview.add_argument("--max-diff-chars", type=int, default=20_000)

    execute = commands.add_parser("execute", help="Execute a snapshot-bound workflow")
    execute.add_argument("--review", action="store_true")
    execute.add_argument("--mode", choices=MODES, required=True)
    execute.add_argument("--target")
    execute.add_argument("--path", action="append", default=[])
    execute.add_argument("--repo", default=".")
    execute.add_argument("--remote")
    execute.add_argument("--message")
    execute.add_argument("--expected-snapshot")

    direct = commands.add_parser("run", help="Run an ordinary workflow in one invocation")
    direct.add_argument("--mode", choices=MODES, required=True)
    direct.add_argument("--target")
    direct.add_argument("--path", action="append", default=[])
    direct.add_argument("--repo", default=".")
    direct.add_argument("--remote")
    direct.add_argument("--message")
    direct.set_defaults(review=False, expected_snapshot=None)

    return root


def emit(payload: dict[str, Any]) -> None:
    # Never echo credential bytes from hooks, commit subjects or command errors.
    def redact(value):
        if isinstance(value, str):
            return "[redacted credential content]" if has_credential(value.encode()) else value
        if isinstance(value, dict):
            return {key: redact(item) for key, item in value.items()}
        if isinstance(value, list):
            return [redact(item) for item in value]
        return value
    payload["timings_ms"] = {**payload.get("timings_ms", {}), **{key: round(value, 3) for key, value in TIMINGS.items()}}
    payload["git_process_count"] = GIT_PROCESS_COUNT
    print(json.dumps(redact(payload), ensure_ascii=False, sort_keys=True))


def main() -> int:
    global GIT_PROCESS_COUNT
    TIMINGS.clear()
    GIT_PROCESS_COUNT = 0
    args = parser().parse_args()
    with measure("total"):
        try:
            if args.command == "preview":
                payload = build_preview(args)
                code = 0 if payload["status"] == "ready" else 2
            else:
                payload, code = execute_workflow(args)
        except (GitCommandError, OSError, ValueError) as error:
            payload, code = {"status": "blocked", "error": str(error)}, 2
    emit(payload)
    return code


if __name__ == "__main__":
    sys.exit(main())
