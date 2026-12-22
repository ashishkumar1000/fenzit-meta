#!/usr/bin/env bun

// Pulls the checked-out branch of every active repo in docs/repo-catalog.yaml,
// plus the meta repo. Fast-forward only. Local changes are stashed only when
// they block the pull, and a stash that does not restore cleanly is kept.
// Runs `bun install --no-save` if the root package.json or bun.lock changed.
// Exit 1 if any repo failed; skipped repos do not change the exit code.
// Takes no arguments (exit 2).

import { spawnSync } from "node:child_process";
import path from "node:path";
import {
	GIT_NO_PROMPT_ENV,
	REPO_ROOT,
	fileExists,
	gitCapture,
	gitStatus,
	loadCatalog,
	repoAbsolutePath,
} from "./lib/workspace-utils.ts";

const git = (cwd: string, args: string[]) =>
	spawnSync("git", args, {
		cwd,
		stdio: "inherit",
		env: GIT_NO_PROMPT_ENV,
	}).status === 0;

/** A half-finished merge, rebase etc. Stashing in this state can lose it. */
function unfinishedOperation(dir: string): boolean {
	const markers = [
		"MERGE_HEAD",
		"CHERRY_PICK_HEAD",
		"REVERT_HEAD",
		"sequencer",
		"rebase-merge",
		"rebase-apply",
	];
	return (
		markers.some((name) => {
			const file = gitCapture(dir, ["rev-parse", "--git-path", name]);
			return file !== null && fileExists(path.resolve(dir, file));
		}) || gitCapture(dir, ["diff", "--name-only", "--diff-filter=U"]) !== ""
	);
}

// --no-autostash: with merge.autostash set, git exits 0 even when restoring conflicts.
// --no-overwrite-ignore: by default git silently replaces ignored files (e.g. a local .env).
const fastForward = (dir: string) =>
	git(dir, ["merge", "--ff-only", "--no-autostash", "--no-overwrite-ignore", "@{u}"]);

/** Returns true when the repo was pulled and local changes are back in place. */
function pull(dir: string): boolean {
	if (fastForward(dir)) return true;

	const stashRef = () => gitCapture(dir, ["rev-parse", "-q", "--verify", "refs/stash"]);
	const before = stashRef();
	console.log(
		"  fast-forward failed — trying again after stashing local changes (stash: workspace:pull)",
	);
	const stashed = git(dir, ["stash", "push", "--include-untracked", "-m", "workspace:pull"]);
	// No new stash means there was nothing to stash: never pop an older one.
	if (stashRef() === before) {
		console.log(
			"  ✗ nothing was stashed, so something else blocks the pull — see git's message above",
		);
		return false;
	}
	if (!stashed) {
		console.log(
			"  ✗ stash was only partly done — check `git status` and `git stash list` (workspace:pull)",
		);
		return false;
	}

	const pulled = fastForward(dir);
	// --index keeps staged files staged; plain pop is the fallback when that is not possible.
	if (git(dir, ["stash", "pop", "--index", "--quiet"])) {
		console.log("  local changes restored");
		return pulled;
	}
	// Only on a clean tree: never pop on top of a half-restored stash.
	const clean = gitCapture(dir, ["status", "--porcelain"]) === "";
	if (clean && git(dir, ["stash", "pop", "--quiet"])) {
		console.log("  ⚠ local changes restored, but staged files may now be unstaged");
		return pulled;
	}
	console.log(pulled ? "  pulled, but" : "  pull failed, and");
	console.log("  ✗ your changes did NOT restore fully. The stash is kept.");
	console.log("    Files may have conflict markers or be partly restored — check before editing.");
	console.log(`    cd ${dir} && git status && git stash list`);
	return false;
}

/** --no-save: never writes a lockfile (fenzit-be must not have one). */
function installIfDepsChanged(dir: string, oldHead: string | null): boolean {
	const range = `${oldHead}..HEAD`;
	const changed = gitCapture(dir, ["diff", "--name-only", range, "--", "package.json", "bun.lock"]);
	if (changed === "") return true;
	console.log("  dependencies changed — running bun install");
	const args = ["install", "--no-save"];
	if (spawnSync(process.execPath, args, { cwd: dir, stdio: "inherit" }).status === 0) return true;
	console.log(`  ✗ bun install failed — run it yourself in ${dir}`);
	return false;
}

// An ignored `--dry-run` would do a real pull, so refuse every argument.
if (process.argv.length > 2) {
	console.error("workspace:pull takes no arguments — nothing was done.");
	process.exit(2);
}

const targets = [
	...loadCatalog()
		.repos.filter((repo) => repo.status === "active")
		.map((repo) => ({ id: repo.id, dir: repoAbsolutePath(repo) })),
	{ id: "fenzit-meta", dir: REPO_ROOT },
];

const skipped: string[] = [];
const failures: string[] = [];

for (const { id, dir } of targets) {
	console.log(`\n${id}`);

	// Checked before fetch: in a folder that is not cloned, git would act on the parent repo.
	const before = gitStatus(dir).state;
	if (before === "not-a-repo") {
		console.log("  ⚠ not cloned — run `bun run workspace:setup`");
		skipped.push(id);
		continue;
	}
	if (before === "git-error") {
		console.log("  ✗ git status failed — check this repo manually");
		failures.push(id);
		continue;
	}
	if (unfinishedOperation(dir)) {
		console.log("  ⚠ skipped: merge/rebase/conflict in progress — finish it first");
		skipped.push(id);
		continue;
	}
	// --prune: without it a branch deleted on the remote still looks up to date.
	if (!git(dir, ["fetch", "--quiet", "--prune"])) {
		console.log("  ✗ fetch failed (offline or no access)");
		failures.push(id);
		continue;
	}

	const { state, behind, branch } = gitStatus(dir);
	if (state === "in-sync" || state === "ahead") {
		console.log(`  ✓ ${branch}: nothing to pull`);
	} else if (state !== "behind") {
		console.log(`  ⚠ skipped: ${state} — check it manually`);
		skipped.push(id);
	} else {
		const oldHead = gitCapture(dir, ["rev-parse", "HEAD"]);
		// Install even if the stash restore failed: HEAD may already have moved.
		const pulled = pull(dir);
		const installed = installIfDepsChanged(dir, oldHead);
		if (pulled && installed) {
			console.log(`  ✓ ${branch}: pulled ${behind} commit(s)`);
		} else {
			console.log("  ✗ not completed — see messages above");
			failures.push(id);
		}
	}
}

const names = (ids: string[]) => (ids.length ? ` (${ids.join(", ")})` : "");
console.log(
	`\n${failures.length} failed${names(failures)}, ${skipped.length} skipped${names(skipped)}`,
);
process.exit(failures.length === 0 ? 0 : 1);
