// Fetches and classifies one repo for workspace-push. Never changes the working tree.

import { spawnSync } from "node:child_process";
import { GIT_NO_PROMPT_ENV, gitCapture, gitStatus, isGitRepo } from "./workspace-utils.ts";
import type { RepoReview } from "./push-triage.tsx";

export type PushTarget = {
	id: string;
	path: string;
	absolutePath: string;
};

/** Fetch so ahead/behind reflects the remote, not the last fetch. Returns
 *  false when the fetch failed (offline, unreachable remote) — the caller
 *  must then warn that the classification may be stale. */
export function fetchRepo(target: PushTarget): boolean {
	// A folder that is not cloned would make git act on the parent repo.
	if (!isGitRepo(target.absolutePath)) return true;
	// --prune: without it a branch deleted on the remote still looks up to date.
	const result = spawnSync("git", ["fetch", "--quiet", "--prune"], {
		cwd: target.absolutePath,
		stdio: "ignore",
		env: GIT_NO_PROMPT_ENV,
	});
	return result.status === 0;
}

/** Classifies a repo and gathers everything the triage UI and applier need.
 *  No git-mutating command runs here (fetch is best-effort and read-only). */
export function reviewRepo(target: PushTarget, fetchFailed: boolean): RepoReview {
	const status = gitStatus(target.absolutePath);

	// For the detail view: local-only commits (empty when in sync) and the
	// working-tree summary. Both reads are best-effort. A failed log must not
	// read as "nothing to push" — say so instead.
	const unpushedCommits =
		status.state === "ahead" || status.state === "behind" || status.state === "diverged"
			? (() => {
					const log = gitCapture(target.absolutePath, ["log", "--oneline", "@{u}.."]);
					if (log === null) {
						return ["⚠ could not list unpushed commits — git log failed"];
					}
					return log.split("\n").filter(Boolean);
				})()
			: [];
	const statusLines =
		status.dirtyCount + status.untrackedCount > 0
			? (gitCapture(target.absolutePath, ["status", "--short"]) ?? "").split("\n").filter(Boolean)
			: [];

	const base = {
		id: target.id,
		path: target.path,
		absolutePath: target.absolutePath,
		branch: status.branch,
		ahead: status.ahead,
		behind: status.behind,
		dirtyCount: status.dirtyCount,
		untrackedCount: status.untrackedCount,
		unpushedCommits,
		statusLines,
		fetchFailed,
		note: null,
		advice: [],
	};

	switch (status.state) {
		case "no-commits":
			return {
				...base,
				state: "no-commits",
				options: ["skip"],
				defaultDecision: "skip",
				note: "fresh repo with no commits yet — nothing to push",
			};
		case "not-a-repo":
			return {
				...base,
				state: "not-a-repo",
				options: ["skip"],
				defaultDecision: "skip",
				note: "not cloned — run `bun run workspace:setup`",
			};
		case "git-error":
			return {
				...base,
				state: "git-error",
				options: ["skip"],
				defaultDecision: "skip",
				note: "git status failed in this repo — check it manually before pushing",
			};
		case "detached":
			return {
				...base,
				state: "detached",
				options: ["skip"],
				defaultDecision: "skip",
				note: "repo is on a detached HEAD — nothing to push; check out a branch first",
			};
		case "no-upstream":
		case "upstream-gone":
			return {
				...base,
				state: status.state,
				options: ["skip", "push-upstream"],
				defaultDecision: "skip",
				note:
					status.state === "no-upstream"
						? "branch has no upstream — can push -u origin to publish it"
						: "upstream branch was deleted on the remote — can re-link it with push -u origin",
				advice: status.branch
					? [`git -C ${target.absolutePath} push -u origin ${status.branch}`]
					: [],
			};
		case "in-sync":
			return {
				...base,
				state: "in-sync",
				options: ["skip"],
				defaultDecision: "skip",
			};
		case "behind":
		case "diverged":
			return {
				...base,
				state: status.state,
				options: ["skip"],
				defaultDecision: "skip",
				note: "local branch is behind origin — pull/rebase first, then re-run",
				// workspace:pull is fast-forward only, so a diverged repo needs a rebase.
				advice: [
					status.state === "behind"
						? "bun run workspace:pull"
						: `git -C ${target.absolutePath} pull --rebase`,
				],
			};
		case "ahead":
			return {
				...base,
				state: "ahead",
				options: ["skip", "push"],
				defaultDecision: status.dirtyCount > 0 ? "skip" : "push",
				note:
					status.dirtyCount > 0
						? "has uncommitted tracked changes — pushing anyway is safe (a push never touches the working tree), but committing first is cleaner"
						: null,
			};
	}
}
