import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, expect, test as base, type Page } from "@playwright/test";
import { SPLITFLOW } from "./playwright.config";

/** A visitor whose Chrome blocks third-party cookies, which only a profile's preferences can set. */
const test = base.extend({
  context: async ({ channel }, provide) => {
    const profile = await mkdtemp(path.join(tmpdir(), "splitflow-e2e-"));
    await mkdir(path.join(profile, "Default"));
    await writeFile(path.join(profile, "Default", "Preferences"), JSON.stringify({ profile: { cookie_controls_mode: 1, block_third_party_cookies: true } }));
    const context = await chromium.launchPersistentContext(profile, { channel, baseURL: SPLITFLOW });
    await provide(context);
    await context.close();
    await rm(profile, { recursive: true, force: true });
  },
});

const notice = (page: Page) => page.getByText("Your browser blocks third-party cookies");
const chat = (page: Page) => page.locator("#ns-msgs");

async function ask(page: Page, request: string) {
  await page.getByRole("textbox", { name: /Type a request/ }).fill(request);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

test("with third-party cookies blocked, a card payment is imported once and the visitor is told why the bank differs", async ({ page }) => {
  await page.goto("/groups/rome");
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");
  await expect(notice(page)).toBeHidden();

  for (const [attempt, outcome] of ["Imported Taxi", "already imported, nothing changed"].entries()) {
    await ask(page, "Import my Tessel Bank card payments into the Trip to Rome.");
    await page.getByRole("button", { name: "Allow", exact: true }).click();
    await expect(chat(page).getByText("Which ones should I import?")).toHaveCount(attempt + 1);
    await ask(page, "Import the taxi");
    await page.getByRole("dialog").getByRole("button", { name: "Import expense" }).click();
    await expect(chat(page)).toContainText(outcome);
  }
  await expect(notice(page)).toBeVisible();
});

test("with third-party cookies blocked, the planned payment is still paid", async ({ page }) => {
  await page.goto("/groups/rome");
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");
  await page.getByRole("button", { name: "Pay with Tessel Bank" }).click();
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await page.getByRole("button", { name: "Save plan" }).click();
  await page.getByRole("button", { name: "Send to Tessel Bank" }).click();
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Open Tessel Bank" }).click();
  await (await opened).getByRole("button", { name: "Pay €50.00" }).click();
  await page.getByRole("button", { name: "Verify payment" }).click();
  await expect(page.getByText("Mario paid Jorge €50.00")).toBeVisible();
});
