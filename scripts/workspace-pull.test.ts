// Runs the real workspace-pull.ts against throwaway repos in the temp folder.

import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import fs from "node:fs";
import {
	at,
	createSandbox,
	git,
	kid,
	publish,
	read,
	removeSandbox,
	run,
	seed,
	write,
} from "./lib/test-sandbox.ts";

setDefaultTimeout(60_000);

const head = () => git(kid(), "log", "-1", "--format=%s");
const stashes = () => git(kid(), "stash", "list").split("\n").filter(Boolean);
const status = () => git(kid(), "status", "--porcelain");

const lines = (first: string, last: string) => `${first}\n2\n3\n4\n5\n6\n7\n${last}\n`;

beforeEach(() =>
	createSandbox({
		"a.txt": lines("one", "end"),
		".gitignore": ".env\nnode_modules/\n",
		"package.json": '{"name":"x"}\n',
	}),
);
afterEach(removeSandbox);

const pull = (extraEnv?: Record<string, string>) => run("workspace-pull.ts", [], extraEnv);

describe("pulling", () => {
	test("git is told not to ask for a password", () => {
		write(kid(".git", "hooks", "post-merge"), '#!/bin/sh\necho "$GIT_TERMINAL_PROMPT" > prompt\n');
		fs.chmodSync(kid(".git", "hooks", "post-merge"), 0o755);
		publish({ "a.txt": lines("two", "end") });
		pull();
		expect(read(kid("prompt"))).toBe("0\n");
	});

	test("an up to date repo is left alone", () => {
		const { code, out } = pull();
		expect(out).toContain("main: nothing to pull");
		expect(code).toBe(0);
	});

	test("a clean repo that is behind gets every new commit", () => {
		publish({ "a.txt": lines("two", "end") }, "c2");
		publish({ "b.txt": "b\n" }, "c3");
		const { code, out } = pull();
		expect(out).toContain("pulled 2 commit(s)");
		expect(out).not.toContain("bun install");
		expect(head()).toBe("c3");
		expect(code).toBe(0);
	});

	test("local changes that do not block the pull are not stashed", () => {
		publish({ "b.txt": "remote\n" });
		write(kid("a.txt"), lines("one", "mine"));
		git(kid(), "add", "a.txt");
		write(kid("u.txt"), "u\n");
		const { code, out } = pull();
		expect(out).not.toContain("stash");
		expect(status()).toBe("M  a.txt\n?? u.txt");
		expect(head()).toBe("c2");
		expect(code).toBe(0);
	});

	test("blocking changes are stashed and come back, staged and untracked too", () => {
		publish({ "a.txt": lines("two", "end") });
		write(kid("a.txt"), lines("one", "mine"));
		git(kid(), "add", "a.txt");
		write(kid("u.txt"), "u\n");
		const { code, out } = pull();
		expect(out).toContain("local changes restored");
		expect(read(kid("a.txt"))).toBe(lines("two", "mine"));
		expect(status()).toBe("M  a.txt\n?? u.txt");
		expect(stashes()).toEqual([]);
		expect(head()).toBe("c2");
		expect(code).toBe(0);
	});
});

describe("never losing local work", () => {
	test("when the staged state cannot come back, the changes still do", () => {
		publish({ "a.txt": "one\n2\n3\nfour\n5\n6\n7\nend\n" });
		write(kid("a.txt"), "one\nmine\n3\n4\n5\n6\n7\nend\n");
		git(kid(), "add", "a.txt");
		const { code, out } = pull();
		expect(out).toContain("staged files may now be unstaged");
		expect(read(kid("a.txt"))).toBe("one\nmine\n3\nfour\n5\n6\n7\nend\n");
		expect(stashes()).toEqual([]);
		expect(code).toBe(0);
	});

	test("a conflicting edit fails and stays in the stash", () => {
		publish({ "a.txt": lines("theirs", "end") });
		write(kid("a.txt"), lines("mine", "end"));
		const { code, out } = pull();
		expect(out).toContain("did NOT restore");
		expect(stashes()).toHaveLength(1);
		expect(git(kid(), "show", "stash@{0}:a.txt")).toStartWith("mine");
		expect(code).toBe(1);
	});

	test("an untracked file that clashes with a new one stays in the stash", () => {
		publish({ "new.txt": "theirs\n" });
		write(kid("new.txt"), "mine\n");
		const { code } = pull();
		expect(git(kid(), "show", "stash@{0}^3:new.txt")).toBe("mine");
		expect(code).toBe(1);
	});

	test("an ignored file is not overwritten and an older stash is not popped", () => {
		publish({ ".env": "remote\n" });
		write(kid("a.txt"), "old work\n");
		git(kid(), "stash", "push", "-q", "-m", "older");
		write(kid(".env"), "SECRET\n");
		const { code, out } = pull();
		expect(out).toContain("nothing was stashed");
		expect(read(kid(".env"))).toBe("SECRET\n");
		expect(stashes()).toHaveLength(1);
		expect(stashes()[0]).toContain("older");
		expect(status()).toBe("");
		expect(head()).toBe("c1");
		expect(code).toBe(1);
	});

	test("merge.autostash does not turn a conflict into a success", () => {
		git(kid(), "config", "merge.autostash", "true");
		publish({ "a.txt": lines("theirs", "end") });
		write(kid("a.txt"), lines("mine", "end"));
		const { code } = pull();
		expect(stashes()[0]).toContain("workspace:pull");
		expect(code).toBe(1);
	});
});

describe("dependencies", () => {
	// A local dependency: without one, a plain `bun install` writes no lockfile either.
	const changed = {
		"package.json": '{"name":"x","dependencies":{"dep":"file:./dep"}}\n',
		"dep/package.json": '{"name":"dep","version":"1.0.0"}\n',
	};

	test("a changed package.json runs install without writing a lockfile", () => {
		publish(changed);
		const { code, out } = pull();
		expect(out).toContain("running bun install");
		expect(fs.existsSync(kid("bun.lock"))).toBe(false);
		expect(status()).toBe("");
		expect(code).toBe(0);
	});

	test("install still runs when the pull worked but the restore did not", () => {
		publish({ ...changed, "a.txt": lines("theirs", "end") });
		write(kid("a.txt"), lines("mine", "end"));
		const { code, out } = pull();
		expect(out).toContain("running bun install");
		expect(code).toBe(1);
	});

	test("a change to bun.lock alone also runs install", () => {
		publish({ "bun.lock": '{"lockfileVersion":1,"workspaces":{"":{"name":"x"}},"packages":{}}\n' });
		expect(pull().out).toContain("running bun install");
	});

	test("a failed install is reported as a failure", () => {
		publish({ "package.json": "not json\n" });
		const { code, out } = pull();
		expect(out).toContain("bun install failed");
		expect(code).toBe(1);
	});
});

describe("repos that must not be touched", () => {
	test.each([
		"MERGE_HEAD",
		"CHERRY_PICK_HEAD",
		"REVERT_HEAD",
		"sequencer",
		"rebase-merge",
		"rebase-apply",
	])("%s present: skipped before fetch", (marker) => {
		publish({ "a.txt": lines("two", "end") });
		write(kid(".git", marker), `${git(kid(), "rev-parse", "HEAD")}\n`);
		const before = git(kid(), "rev-parse", "origin/main");
		const { code, out } = pull();
		expect(out).toContain("in progress");
		expect(git(kid(), "rev-parse", "origin/main")).toBe(before);
		expect(head()).toBe("c1");
		expect(code).toBe(0);
	});

	test("a repo left with conflicts is skipped on the next run", () => {
		publish({ "a.txt": lines("theirs", "end") });
		write(kid("a.txt"), lines("mine", "end"));
		pull();
		publish({ "b.txt": "b\n" }, "c3");
		const { code, out } = pull();
		expect(out).toContain("in progress");
		expect(head()).toBe("c2");
		expect(stashes()).toHaveLength(1);
		expect(code).toBe(0);
	});

	test("a retired repo is left out", () => {
		write(
			at("meta", "docs", "repo-catalog.yaml"),
			"repos:\n  - {id: app, path: kids/app, status: retired}\n",
		);
		publish({ "a.txt": lines("two", "end") });
		expect(pull().out).not.toContain("app");
		expect(head()).toBe("c1");
	});

	test("any argument is refused before anything is pulled", () => {
		publish({ "a.txt": lines("two", "end") });
		const { code } = run("workspace-pull.ts", ["--dry-run"]);
		expect(head()).toBe("c1");
		expect(code).toBe(2);
	});

	test("a diverged repo is skipped", () => {
		publish({ "a.txt": lines("two", "end") });
		git(kid(), "commit", "-qm", "local", "--allow-empty");
		const { code, out } = pull();
		expect(out).toContain("skipped: diverged");
		expect(head()).toBe("local");
		expect(code).toBe(0);
	});

	test("a detached HEAD is skipped", () => {
		publish({ "a.txt": lines("two", "end") });
		git(kid(), "checkout", "-q", "--detach");
		expect(pull().out).toContain("skipped: detached");
		expect(head()).toBe("c1");
	});

	test("a branch deleted on the remote is not reported as up to date", () => {
		git(kid(), "checkout", "-q", "-b", "gone");
		git(kid(), "push", "-q", "-u", "origin", "gone");
		git(seed(), "push", "-q", "origin", "--delete", "gone");
		expect(pull().out).toContain("skipped: upstream-gone");
	});

	test("a folder that is not cloned never makes git act on the meta repo", () => {
		fs.rmSync(kid(), { recursive: true });
		fs.mkdirSync(kid());
		const { code, out } = pull({ GIT_TRACE: "1" });
		expect(out).toContain("not cloned");
		expect(git(at("meta"), "stash", "list")).toBe("");
		// The meta repo is a target too, so exactly one fetch (its own) is expected.
		expect(out.match(/built-in: git fetch/g)).toHaveLength(1);
		expect(code).toBe(0);
	});

	test("a failed fetch is a failure and names the repo", () => {
		git(kid(), "remote", "set-url", "origin", at("nowhere.git"));
		const { code, out } = pull();
		expect(out).toContain("1 failed (app)");
		expect(code).toBe(1);
	});
});
