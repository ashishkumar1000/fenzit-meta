#!/usr/bin/env bun

import { gitCapture, isGitRepo, loadCatalog, repoAbsolutePath } from "./lib/workspace-utils.ts";

const catalog = loadCatalog();

for (const repo of catalog.repos.filter((entry) => entry.status === "active")) {
	const targetPath = repoAbsolutePath(repo);
	console.log(`\n${repo.path} (${repo.id})`);

	if (!isGitRepo(targetPath)) {
		console.log("  not cloned yet — run `bun run workspace:setup`");
		continue;
	}

	const status = gitCapture(targetPath, ["status", "--short", "--branch"]);
	if (status === null) {
		console.log("  ✗ git status failed — check this repo manually");
		continue;
	}
	for (const line of status.split("\n").filter(Boolean)) {
		console.log(`  ${line}`);
	}
}

console.log("");
