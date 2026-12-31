import { defineConfig } from "@playwright/test";

/** The local origins the committed agent files name. Two hosts, so the sites are cross-site as in production. */
export const SPLITFLOW = "http://localhost:3000";
export const OPENBANK = "http://127.0.0.1:3001";

const site = (app: string, url: string) => ({
  command: "pnpm start",
  cwd: `../apps/${app}`,
  url: `${url}/api/health`,
  reuseExistingServer: !process.env.CI,
});

export default defineConfig({
  testDir: ".",
  // Each test is a new visitor with their own copy of the demo, so they can run at once.
  fullyParallel: true,
  // They mostly wait for the page, so more of them than cores still finish sooner.
  workers: 4,
  // The first tests share the CPU with the servers' first requests and check_site.mjs, which on a CI machine takes over 5 seconds.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: SPLITFLOW,
    // The Chrome already on the machine, the same one check_site.mjs uses: nothing to download.
    channel: "chrome",
  },
  webServer: [site("splitflow", SPLITFLOW), site("openbank", OPENBANK)],
});
