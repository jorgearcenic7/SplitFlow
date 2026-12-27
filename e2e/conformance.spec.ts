import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { OPENBANK, OPENRECEIPTS, SPLITFLOW } from "./playwright.config";

const CHECK = fileURLToPath(new URL("../.agentic-web/conformance/check_site.mjs", import.meta.url));

// The official Stage 1 check, without its one real model request: that needs a key and the deployed site.
for (const [name, origin] of [["SplitFlow", SPLITFLOW], ["OpenBank", OPENBANK], ["OpenReceipts", OPENRECEIPTS]] as const) {
  test(`${name} passes check_site.mjs`, async () => {
    test.setTimeout(120_000);
    const args = [CHECK, `${origin}/`, "--local-site", "--scripted-only"];
    // A failed check exits with an error, whose stdout is the report.
    const { stdout } = await promisify(execFile)(process.execPath, args).catch((error: { stdout: string }) => error);
    expect(stdout).toContain("Result: PASS.");
  });
}
