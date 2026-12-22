// Throwaway repos in the temp folder for the workspace script tests: a bare remote,
// a "seed" clone that publishes to it, and a meta repo with one child, "app".

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// The developer's own git config (autostash, hooks, signing) must not change results.
export const env: Record<string, string | undefined> = {
	// GIT_DIR and friends (set inside git hooks) would point the tests at a real repo.
	...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
	CI: undefined, // Ink does not draw its screen live under CI
	GIT_CONFIG_GLOBAL: "/dev/null",
	GIT_CONFIG_NOSYSTEM: "1",
	GIT_AUTHOR_NAME: "t",
	GIT_AUTHOR_EMAIL: "t@t",
	GIT_COMMITTER_NAME: "t",
	GIT_COMMITTER_EMAIL: "t@t",
};

let root = "";
export const at = (...parts: string[]) => path.join(root, ...parts);
export const kid = (...parts: string[]) => at("meta", "kids", "app", ...parts);
export const seed = (...parts: string[]) => at("seed", ...parts);
export const script = (name: string) => at("meta", "scripts", name);

export function git(dir: string, ...args: string[]): string {
	const result = spawnSync("git", args, { cwd: dir, env, encoding: "utf8" });
	if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
	return result.stdout.trimEnd();
}

export const write = (file: string, text: string) => fs.writeFileSync(file, text);
export const read = (file: string) => fs.readFileSync(file, "utf8");

/** Commit the given files in a repo, without pushing. */
export function commit(dir: string, files: Record<string, string>, message: string): void {
	for (const [name, text] of Object.entries(files)) {
		fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
		write(path.join(dir, name), text);
	}
	git(dir, "add", "--force", ...Object.keys(files));
	git(dir, "commit", "-qm", message);
}

/** Commit in the seed repo and push to the remote. */
export function publish(files: Record<string, string>, message = "c2"): void {
	commit(seed(), files, message);
	git(seed(), "push", "-q", "origin", "main");
}

export function run(name: string, args: string[] = [], extraEnv: Record<string, string> = {}) {
	const result = spawnSync(process.execPath, [script(name), ...args], {
		// A private cache: `bun install` in a test must not touch the developer's own.
		env: { ...env, BUN_INSTALL_CACHE_DIR: at("bun-cache"), ...extraEnv },
		encoding: "utf8",
	});
	return { code: result.status, out: result.stdout + result.stderr };
}

export function createSandbox(files: Record<string, string>): void {
	root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "workspace-test-")));
	const scripts = path.join(import.meta.dir, "..");
	fs.mkdirSync(at("meta", "docs"), { recursive: true });
	fs.cpSync(scripts, at("meta", "scripts"), { recursive: true });
	fs.symlinkSync(path.join(scripts, "..", "node_modules"), at("meta", "node_modules"));
	git(at("meta"), "init", "-q", "-b", "main");
	write(
		at("meta", "docs", "repo-catalog.yaml"),
		"repos:\n  - {id: app, path: kids/app, status: active}\n",
	);
	git(root, "init", "-q", "--bare", "-b", "main", "remote.git");
	git(root, "clone", "-q", "remote.git", "seed");
	publish(files, "c1");
	git(root, "clone", "-q", "remote.git", kid());
}

export const removeSandbox = () => fs.rmSync(root, { recursive: true, force: true });
