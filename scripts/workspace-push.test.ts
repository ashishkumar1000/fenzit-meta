// Runs the real workspace-push.ts against throwaway repos, with and without a terminal.

import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import fs from "node:fs";
import {
	at,
	commit,
	createSandbox,
	env,
	git,
	kid,
	publish,
	removeSandbox,
	run,
	script,
	write,
} from "./lib/test-sandbox.ts";

setDefaultTimeout(60_000);
beforeEach(() => createSandbox({ "a.txt": "one\n" }));
afterEach(removeSandbox);

const remote = (ref = "main") => git(at("remote.git"), "log", "-1", "--format=%s", ref);
const branches = () => git(at("remote.git"), "branch", "--format=%(refname:short)");
const ahead = () => commit(kid(), { "a.txt": "two\n" }, "mine");
const push = (...args: string[]) => run("workspace-push.ts", ["--no-interactive", ...args]);

/** Runs the script in a real terminal and types `keys` once the review screen is up. */
async function pushInTerminal(keys: string[], args: string[] = []) {
	let out = "";
	const proc = Bun.spawn([process.execPath, script("workspace-push.ts"), ...args], {
		env: env as Record<string, string>,
		terminal: {
			cols: 200,
			rows: 50,
			data: (_terminal, data) => {
				out += new TextDecoder().decode(data);
			},
		},
	});
	// Stop waiting if the script dies before drawing the screen.
	while (!out.includes("Review repos before pushing") && proc.exitCode === null) {
		await Bun.sleep(20);
	}
	expect(out).toContain("Review repos before pushing");
	for (const key of keys) {
		await Bun.sleep(300);
		proc.terminal?.write(key);
	}
	const code = await proc.exited;
	proc.terminal?.close();
	return { code, out };
}

describe("plain output", () => {
	test("a clean repo that is ahead is pushed", () => {
		ahead();
		expect(push().code).toBe(0);
		expect(remote()).toBe("mine");
	});

	test("--dry-run pushes nothing", () => {
		ahead();
		expect(push("--dry-run").out).toContain("would push");
		expect(remote()).toBe("c1");
	});

	test("uncommitted tracked changes block the push, untracked files do not", () => {
		ahead();
		write(kid("a.txt"), "dirty\n");
		expect(push().out).toContain("uncommitted tracked changes");
		expect(remote()).toBe("c1");
		git(kid(), "checkout", "-q", "a.txt");
		write(kid("u.txt"), "u\n");
		push();
		expect(remote()).toBe("mine");
	});

	test.each([false, true])("behind origin (also ahead: %p) is never pushed", (alsoAhead) => {
		if (alsoAhead) ahead();
		publish({ "b.txt": "b\n" }, "theirs");
		const { code, out } = push();
		expect(out).toContain(alsoAhead ? "pull --rebase" : "bun run workspace:pull");
		expect(remote()).toBe("theirs");
		expect(code).toBe(0);
	});

	test("a branch deleted on the remote is reported, not called in sync or recreated", () => {
		git(kid(), "checkout", "-q", "-b", "gone");
		git(kid(), "push", "-q", "-u", "origin", "gone");
		git(at("seed"), "push", "-q", "origin", "--delete", "gone");
		const { code, out } = push();
		expect(out).toContain("upstream branch was deleted");
		expect(branches()).toBe("main");
		expect(code).toBe(0);
	});

	test("a new branch is not published without being asked", () => {
		git(kid(), "checkout", "-q", "-b", "new");
		expect(push().out).toContain("push -u origin new");
		expect(branches()).toBe("main");
	});

	test("a rejected push is a failure", () => {
		ahead();
		const hook = at("remote.git", "hooks", "pre-receive");
		write(hook, "#!/bin/sh\nexit 1\n");
		fs.chmodSync(hook, 0o755);
		const { code, out } = push();
		expect(out).toContain("failed 1");
		expect(code).toBe(1);
	});

	test("git is told not to ask for a password", () => {
		ahead();
		const hook = kid(".git", "hooks", "pre-push");
		write(hook, '#!/bin/sh\necho "$GIT_TERMINAL_PROMPT" > prompt\n');
		fs.chmodSync(hook, 0o755);
		push();
		expect(fs.readFileSync(kid("prompt"), "utf8")).toBe("0\n");
	});

	test("a failed fetch is warned about", () => {
		git(kid(), "remote", "set-url", "origin", at("nowhere.git"));
		expect(push().out).toContain("git fetch failed");
	});

	test("--except leaves that repo alone", () => {
		ahead();
		expect(push("--except", "app").code).toBe(0);
		expect(remote()).toBe("c1");
	});

	test("bad arguments exit 2 and push nothing", () => {
		ahead();
		expect(push("--only", "nope").code).toBe(2);
		expect(push("--force").code).toBe(2);
		expect(remote()).toBe("c1");
	});

	test("a folder that is not cloned never makes git act on the meta repo", () => {
		fs.rmSync(kid(), { recursive: true });
		fs.mkdirSync(kid());
		const { code, out } = run("workspace-push.ts", ["--only", "app"], { GIT_TRACE: "1" });
		expect(out).toContain("not cloned");
		expect(out).not.toContain("built-in: git fetch");
		expect(code).toBe(0);
	});
});

describe("review screen", () => {
	test("ctrl+c pushes nothing", async () => {
		ahead();
		const { code, out } = await pushInTerminal(["\x03"]);
		expect(out).toContain("Pushed 0");
		expect(remote()).toBe("c1");
		expect(code).toBe(0);
	});

	test.each(["\r", "q"])("%j keeps the shown action and pushes", async (key) => {
		ahead();
		await pushInTerminal([key]);
		expect(remote()).toBe("mine");
	});

	test("q drops a changed choice and keeps the default", async () => {
		ahead();
		await pushInTerminal(["\x1b[C", "q"]);
		expect(remote()).toBe("mine");
	});

	test("a new branch is published when chosen", async () => {
		git(kid(), "checkout", "-q", "-b", "new");
		await pushInTerminal(["\x1b[C", "\r"]);
		expect(branches()).toContain("new");
	});

	test("dry run of a new branch chosen for publishing succeeds and publishes nothing", async () => {
		git(kid(), "checkout", "-q", "-b", "new");
		const { code, out } = await pushInTerminal(["\x1b[C", "\r"], ["--dry-run"]);
		expect(out).toContain("would publish  new");
		expect(branches()).toBe("main");
		expect(code).toBe(0);
	});
});

describe("setup and status", () => {
	test("setup clones active repos only", () => {
		const entry = (id: string, state: string) =>
			`  - {id: ${id}, path: kids/${id}, status: ${state}, default_branch: main, remote: ${at("remote.git")}}\n`;
		write(
			at("meta", "docs", "repo-catalog.yaml"),
			`core_root: kids\nexternal_root: ext\nrepos:\n${entry("new", "active")}${entry("old", "retired")}`,
		);
		expect(run("setup-workspace.ts").code).toBe(0);
		expect(fs.existsSync(at("meta", "kids", "new", ".git"))).toBe(true);
		expect(fs.existsSync(at("meta", "kids", "old"))).toBe(false);
	});

	test("status says so when git fails", () => {
		write(kid(".git", "index"), "broken");
		expect(run("workspace-status.ts").out).toContain("git status failed");
	});
});
