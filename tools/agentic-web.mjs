// Fetches the official agentic-web repo at the pinned commit into .agentic-web/, for the
// agent network build and check scripts. Safe to run again.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = "https://github.com/cognizant-ai-labs/agentic-web.git";
const COMMIT = "588a6b150af31d513a3a8df1be2349d51eabeb58";
const DIR = fileURLToPath(new URL("../.agentic-web", import.meta.url));

const git = (...args) => execFileSync("git", args, { stdio: "inherit" });

if (!existsSync(DIR)) {
  git("clone", "--quiet", REPO, DIR);
}
git("-C", DIR, "fetch", "--quiet", "origin", COMMIT);
git("-C", DIR, "checkout", "--quiet", "--detach", COMMIT);
console.log(`agentic-web ready at ${COMMIT.slice(0, 7)}`);
