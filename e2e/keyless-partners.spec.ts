import { expect, test, type Page } from "@playwright/test";
import { OPENBANK, OPENRECEIPTS } from "./playwright.config";

// The keyless demo beyond paying: the same visitor across the three sites, with SplitFlow's scripted model.

const scripted = (page: Page) => page.locator("#ns-msgs .ns-msg.bot").filter({ hasText: "(Scripted demo reply, not an AI model.)" });

async function openDemo(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");
}

async function ask(page: Page, request: string) {
  await page.locator("#ns-input").fill(request);
  await page.locator("#ns-input").press("Enter");
}

test("OpenReceipts reads a receipt and saves a match with the visitor's OpenBank card payment", async ({ page, context }) => {
  const bank = await context.newPage();
  await bank.goto(OPENBANK);
  const taxi = /Taxi[^\n]*(tx_[0-9a-f-]{36})/.exec(await bank.locator("body").innerText())?.[1];
  expect(taxi).toBeDefined();

  await openDemo(page, OPENRECEIPTS);
  await ask(page, "What is on receipt rcp_rome-taxi?");
  await expect(scripted(page).last()).toContainText("l2: 2 × Luggage, €4.00 (400 cents)");

  await ask(page, `Match receipt rcp_rome-taxi with OpenBank card payment ${taxi}`);
  await page.getByRole("button", { name: "Confirm actions" }).click();
  await expect(scripted(page).last()).toContainText("with high confidence");
});

test("SplitFlow's assistant shows a receipt split as a draft, and the visitor adds it", async ({ page }) => {
  await openDemo(page, "/groups/rome");
  await page.getByRole("button", { name: "Ask the assistant" }).click();
  await expect(scripted(page).last()).toContainText("€97.50 paid by Mario");
  await page.locator('section[aria-labelledby="receipt-split-heading"]').getByRole("button", { name: "Add expense" }).click();
  await expect(page.getByText("Trattoria Sole (demo) (receipt rcp_rome-trattoria)")).toBeVisible();
});

test("SplitFlow proposes instalments for what is left after today's payment", async ({ page }) => {
  await openDemo(page, "/groups/rome");
  const plan = async () => {
    await page.getByRole("button", { name: "Pay with OpenBank" }).click();
    await page.getByRole("button", { name: "Allow", exact: true }).click();
    await page.getByRole("button", { name: "Confirm actions" }).click();
  };
  await plan();
  await page.getByRole("button", { name: "Spread the rest" }).click();
  await expect(page.getByText("Proposed instalments")).toBeVisible();
  await expect(scripted(page).last()).toContainText("€70.00 left after today's payment in 2 instalments: €35.00");

  // A new plan changes what is left, so the old proposal goes.
  await plan();
  await expect(page.getByText("Proposed instalments")).toBeHidden();
});
