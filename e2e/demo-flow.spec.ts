import { expect, test, type BrowserContext, type Page, type Request } from "@playwright/test";
import { OPENBANK, SPLITFLOW } from "./playwright.config";
import { DONE, ROUTER, scriptModel, VISITOR_KEY } from "./scripted-model";

// docs/DEMO_SCRIPT.md, with the numbers it promises.

test("Mario pays €50 now, keeps €30 in the bank and owes €70", async ({ page, context }) => {
  const modelRequests = await scriptModel(context);
  const sent = recordRequests(context);

  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Open the demo" }).click();
  await expect(debt(page)).toContainText("€120.00");
  await connectAssistant(page);

  await planPayment(page);
  await expect(page.getByText("Pay Jorge €50.00 now and €70.00 later, keeping €30.00 in the bank.").first()).toBeVisible();
  const log = page.getByRole("region", { name: "Agent log" });
  await expect(log).toContainText("Tessel Bank agentRead the bank balance");

  const bankWindow = await openBankWindow(page);
  expect(new URL(bankWindow.url()).origin).toBe(OPENBANK);
  await expect(bankWindow.getByRole("definition")).toContainText([/balance €80\.00/, "Jorge", "€50.00", "€30.00", "€30.00", /^pi_/]);
  await expectBalances(context, { Mario: "€80.00", Jorge: "€250.00" });

  await bankWindow.getByRole("button", { name: "Pay €50.00" }).click();
  await expect(replies(page)).toHaveCount(2);
  await expect.poll(() => bankWindow.isClosed()).toBe(true);
  await expectBalances(context, { Mario: "€30.00", Jorge: "€300.00" });

  // Only SplitFlow's server, asking the bank's, settles the debt.
  await expect(debt(page)).toContainText("€120.00");
  await page.getByRole("button", { name: "Verify payment" }).click();
  await expect(page.getByText("Mario paid Jorge €50.00")).toBeVisible();
  await expect(debt(page)).toContainText("€70.00");

  expect(modelRequests.length).toBeGreaterThan(0);
  expect(await carryingKey(sent)).toEqual([ROUTER]);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.waitForURL("**/dashboard");
  await page.getByRole("link", { name: /Trip to Rome/ }).click();
  await expect(debt(page)).toContainText("€120.00");
  await expectBalances(context, { Mario: "€80.00", Jorge: "€250.00" });
});

test("declining the consent card sends Tessel Bank nothing", async ({ page, context }) => {
  await scriptModel(context);
  await page.goto("/groups/rome");
  await connectAssistant(page);
  const sent = recordRequests(context);

  await page.getByRole("button", { name: "Pay with Tessel Bank" }).click();
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(replies(page)).toHaveCount(1);

  expect(sent.map(({ request }) => request.url()).filter((url) => new URL(url).origin === OPENBANK)).toEqual([]);
  await expect(page.getByText("Payment plan", { exact: true })).toBeHidden();
});

test("cancelling in Tessel Bank's window pays nothing", async ({ page, context }) => {
  await scriptModel(context);
  await page.goto("/groups/rome");
  await connectAssistant(page);
  await planPayment(page);

  const bankWindow = await openBankWindow(page);
  await bankWindow.getByRole("button", { name: "Don't pay" }).click();
  await expect(replies(page)).toHaveCount(2);
  await expect(replies(page).last()).toContainText("Nothing was paid.");

  await expectBalances(context, { Mario: "€80.00", Jorge: "€250.00" });
  await page.getByRole("button", { name: "Verify payment" }).click();
  await expect(page.getByText("Tessel Bank has no payment for this plan yet.")).toBeVisible();
  await expect(debt(page)).toContainText("€120.00");
});

test("taking two minutes in Tessel Bank's window does not end the turn", async ({ page, context }) => {
  await scriptModel(context);
  await page.clock.install();
  await page.goto("/groups/rome");
  await connectAssistant(page);
  await planPayment(page);

  const bankWindow = await openBankWindow(page);
  const pay = bankWindow.getByRole("button", { name: "Pay €50.00" });
  await expect(pay).toBeVisible();
  await page.clock.fastForward("02:00");
  await pay.click();
  await expect(replies(page)).toHaveCount(2);
  await expect(replies(page).last()).toContainText("transferId");
});

test("without a key, the scripted demo pays the plan and no AI provider is called", async ({ page, context }) => {
  const sent = recordRequests(context);
  await page.goto("/groups/rome");
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");

  await requestPlan(page);
  await expect(page.getByText("Pay Jorge €50.00 now and €70.00 later, keeping €30.00 in the bank.").first()).toBeVisible();
  const bankWindow = await openBankWindow(page);
  await bankWindow.getByRole("button", { name: "Pay €50.00" }).click();
  await expect.poll(() => bankWindow.isClosed()).toBe(true);
  await expectBalances(context, { Mario: "€30.00", Jorge: "€300.00" });

  await page.getByRole("button", { name: "Verify payment" }).click();
  await expect(debt(page)).toContainText("€70.00");
  expect(new Set(sent.map(({ request }) => new URL(request.url()).origin))).toEqual(new Set([SPLITFLOW, OPENBANK]));
});

test("the guided tour leads from the debt to the verified payment", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Take the guided tour" }).click();
  const tour = page.getByRole("region", { name: "Guided tour" });
  const next = page.locator(".tour-target");

  await expect(tour).toContainText("Mario owes Jorge €120.00");
  await expect(next).toHaveText("Pay with Tessel Bank");
  await next.click();
  await expect(tour).toContainText("Let the two agents talk");
  await expect(next).toHaveText("Allow");
  await next.click();
  await expect(tour).toContainText("Check the figures");
  await page.getByRole("button", { name: "Save plan" }).click();

  await expect(tour).toContainText("Send the €50.00 to the bank");
  await expect(next).toContainText("Send to Tessel Bank");
  await next.click();
  await expect(tour).toContainText("Allow the payment request");
  await next.click();
  await expect(next).toHaveText("Open Tessel Bank");
  const opened = page.waitForEvent("popup");
  await next.click();
  await (await opened).getByRole("button", { name: "Pay €50.00" }).click();

  await expect(tour).toContainText("Check it with the bank");
  await expect(next).toHaveText("Verify payment");
  await next.click();
  await expect(tour).toContainText("€50.00 paid, €70.00 left");

  await tour.getByRole("button", { name: "Close" }).click();
  await expect(tour).toBeHidden();
});

test("the plan can be sent as soon as the assistant finishes it, however slow the model is", async ({ page }) => {
  await page.route("**/api/demo-model/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.goto("/groups/rome");
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");
  await requestPlan(page);

  await expect(page.getByRole("button", { name: "Assistant is working…" })).toBeDisabled();
  const bankWindow = await openBankWindow(page);
  await expect(bankWindow.getByRole("button", { name: "Pay €50.00" })).toBeVisible();
});

test("a payment asked for before the assistant loads is sent once it is ready", async ({ page }) => {
  let load = () => {};
  const held = new Promise<void>((resolve) => (load = resolve));
  await page.route("**/site.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/groups/rome", { waitUntil: "commit" });
  await page.getByRole("button", { name: "Pay with Tessel Bank" }).click();
  await expect(page.locator("#assistant-status")).toContainText("Your request will be sent as soon as it is ready.");

  load();
  await expect(page.getByRole("button", { name: "Allow", exact: true })).toHaveCount(1);
});

test("cancelling the plan saves nothing", async ({ page }) => {
  await page.goto("/groups/rome");
  await expect(page.locator("#assistant-status")).toContainText("Demo mode");
  await page.getByRole("button", { name: "Pay with Tessel Bank" }).click();
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await page.getByRole("dialog", { name: "Save this payment plan?" }).press("Escape");
  await expect(page.getByText("You declined, so nothing happened.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Payment plan" })).toBeHidden();
});

test("an expense added from the dialog changes the balances", async ({ page }) => {
  await page.goto("/groups/rome");
  await page.getByRole("button", { name: "Add expense" }).click();
  const dialog = page.getByRole("dialog", { name: "Add an expense" });
  await dialog.getByLabel("Amount (EUR)").fill("45");
  await dialog.getByRole("button", { name: "Add expense" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Add a description");

  await dialog.getByLabel("Description").fill("Taxi to the airport");
  await dialog.getByText("Gonzalo").first().click();
  await expect(dialog.getByText("€15.00")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Add expense" }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByText("Added “Taxi to the airport”.")).toBeVisible();
  await expect(debt(page)).toContainText("€105.00");
});

const debt = (page: Page) => page.getByRole("listitem").filter({ hasText: "Mario pays Jorge" });
const replies = (page: Page) => page.locator("#ns-msgs .ns-msg.bot").filter({ hasText: DONE });

/** Types the key in the assistant's settings, as a visitor would, opening them first when they are closed. */
async function connectAssistant(page: Page) {
  const key = page.locator("#ns-key");
  await key.waitFor({ state: "attached" });
  if (!(await key.isVisible())) await page.locator(".ns-settings > summary").click();
  await key.fill(VISITOR_KEY);
  await page.getByRole("button", { name: "Save and start" }).click();
  await expect(page.locator("#assistant-status")).toHaveText("Assistant connected to this page.");
}

async function requestPlan(page: Page) {
  await page.getByRole("button", { name: "Pay with Tessel Bank" }).click();
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  const review = page.getByRole("dialog", { name: "Save this payment plan?" });
  await expect(review.getByRole("definition")).toHaveText(["€50.00", "€70.00", "€30.00"]);
  await review.getByRole("button", { name: "Save plan" }).click();
}

async function planPayment(page: Page) {
  await requestPlan(page);
  await expect(replies(page)).toHaveCount(1);
}

async function openBankWindow(page: Page): Promise<Page> {
  await page.getByRole("button", { name: "Send to Tessel Bank" }).click();
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Open Tessel Bank" }).click();
  return opened;
}

/** The balances on Tessel Bank's own page, in this visitor's session. */
async function expectBalances(context: BrowserContext, balances: Record<string, string>) {
  const bank = await context.newPage();
  await bank.goto(OPENBANK);
  for (const [holder, balance] of Object.entries(balances)) {
    await expect(bank.getByRole("region", { name: holder })).toContainText(balance);
  }
  await bank.close();
}

interface Sent {
  request: Request;
  headers: Promise<Record<string, string>>;
}

/** Every request from now on. Headers are read at once: Tessel Bank's window closes itself, and then they are gone. */
function recordRequests(context: BrowserContext): Sent[] {
  const sent: Sent[] = [];
  context.on("request", (request) => sent.push({ request, headers: request.allHeaders().catch(() => request.headers()) }));
  return sent;
}

/**
 * The origins that received the visitor's key, in the address, the headers or the body. On loopback hosts only, the
 * official runtime (runtime/byok.js) also keeps the key in a cookie, which a deployed site never gets, so that one
 * cookie does not count.
 */
async function carryingKey(sent: Sent[]): Promise<string[]> {
  const origins = new Set<string>();
  for (const { request, headers } of sent) {
    const text = JSON.stringify(await headers).replace(/nsweb_byok_profiles_v1=[^;"]*/, "");
    if ([request.url(), text, request.postData() ?? ""].some((part) => part.includes(VISITOR_KEY))) {
      origins.add(new URL(request.url()).origin);
    }
  }
  return [...origins];
}
