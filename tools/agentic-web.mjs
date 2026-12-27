// Fetches the official agentic-web repo at the pinned commit into .agentic-web/, for the
// agent network build and check scripts. Safe to run again.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = "https://github.com/cognizant-ai-labs/agentic-web.git";
const COMMIT = "588a6b150af31d513a3a8df1be2349d51eabeb58";
const DIR = fileURLToPath(new URL("../.agentic-web", import.meta.url));

const git = (...args) => execFileSync("git", ["-C", DIR, ...args], { stdio: "inherit" });

// A detached HEAD holds the commit itself, so a pinned copy needs no network.
const HEAD = `${DIR}/.git/HEAD`;
if (!existsSync(HEAD) || readFileSync(HEAD, "utf8").trim() !== COMMIT) {
  mkdirSync(DIR, { recursive: true });
  git("init", "--quiet");
  git("fetch", "--quiet", "--depth", "1", REPO, COMMIT);
  git("checkout", "--quiet", "--detach", COMMIT);
}
console.log(`agentic-web ready at ${COMMIT.slice(0, 7)}`);
