import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { OPENBANK, SPLITFLOW } from "./playwright.config";

const CHECK = fileURLToPath(new URL("../.agentic-web/conformance/check_site.mjs", import.meta.url));

// The official Stage 1 check, without its one real model request: that needs a key and the deployed site.
for (const [name, origin] of [["SplitFlow", SPLITFLOW], ["Tessel Bank", OPENBANK]] as const) {
  test(`${name} passes check_site.mjs`, async () => {
    test.setTimeout(120_000);
    const args = [CHECK, `${origin}/`, "--local-site", "--scripted-only"];
    // A failed check exits with an error, whose stdout is the report.
    const { stdout } = await promisify(execFile)(process.execPath, args).catch((error: { stdout: string }) => error);
    expect(stdout).toContain("Result: PASS.");
    // P4 also passes with a warning, when an action writes before the visitor agrees or its question hides the arguments.
    expect(stdout).not.toMatch(/WARN\s+P4/);
  });
}
