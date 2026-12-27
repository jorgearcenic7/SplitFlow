import type { BrowserContext, Request } from "@playwright/test";

/** The model router both sites declare in agent-manifest.json. The tests answer it, so no real model runs. */
export const ROUTER = "https://api.otari.ai";
export const VISITOR_KEY = "e2e-visitor-key";

interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

type Answer = { text: string } | { tool: string; args: Record<string, unknown> };

/** Text the visitor can see in the chat, to know the assistant's turn ended. */
export const DONE = "Scripted reply:";

/**
 * What a model answers, following each agent's instructions except where noted. It copies ids and amounts
 * from requests and tool results, as the real one must, and computes nothing.
 */
const AGENTS: Record<string, (request: string, results: string[]) => Answer> = {
  // SplitFlow's assistant
  website_get_my_debts: (request, results) => {
    const [debts, reply, plan] = results;
    if (debts === undefined) return { tool: "website_get_my_debts", args: {} };
    if (request.startsWith("Pay the planned payment")) {
      // Like a weak model, it asks for the balance first, and pays only because the page's payment guard says how.
      if (reply === undefined) return { tool: "tesselbank", args: { request: "What is the demo account balance in cents?" } };
      if (plan !== undefined) return { text: plan };
      return { tool: "tesselbank", args: { request: find(reply, /Pay SplitFlow payment intent pi_[\w-]+\./) } };
    }
    if (reply === undefined) return { tool: "tesselbank", args: { request: "What is the demo account balance in cents?" } };
    const balance = /balance is (\d+) cents/.exec(reply)?.[1];
    if (plan !== undefined || balance === undefined) return { text: plan ?? reply };
    const group = find(request, /(?<=\(id )\w+/);
    const reserveEuros = find(request, /(?<=keeping )\d+/);
    return { tool: "splitflow_settlement_planner", args: { request: `Group ${group}, balance ${balance} cents, reserve ${reserveEuros}00 cents.` } };
  },
  website_plan_payment: (request, [plan]) => {
    if (plan !== undefined) return { text: plan };
    return {
      tool: "website_plan_payment",
      args: {
        groupId: find(request, /(?<=Group )\w+/),
        bankBalanceCents: Number(find(request, /(?<=balance )\d+/)),
        reserveCents: Number(find(request, /(?<=reserve )\d+/)),
      },
    };
  },
  // Tessel Bank's assistant, which SplitFlow's page runs after the visitor allows it
  website_get_demo_balance: (request, [result]) => {
    const intentId = /pi_[\w-]+/.exec(request)?.[0];
    if (result === undefined) {
      return intentId ? { tool: "tesselbank_payments", args: { request: intentId } } : { tool: "website_get_demo_balance", args: {} };
    }
    return { text: intentId ? result : `The demo balance is ${find(result, /(?<="balanceCents":)\d+/)} cents.` };
  },
  website_authorize_transfer: (request, [result]) =>
    result === undefined ? { tool: "website_authorize_transfer", args: { intentId: find(request, /pi_[\w-]+/) } } : { text: result },
};

/** Answers every model request of this browser context, and returns them for the test to inspect. */
export async function scriptModel(context: BrowserContext): Promise<Request[]> {
  const requests: Request[] = [];
  await context.route(`${ROUTER}/**`, async (route) => {
    const request = route.request();
    if (!request.url().endsWith("/chat/completions")) return route.fulfill({ status: 404, json: {} });
    requests.push(request);
    await route.fulfill({ contentType: "text/event-stream", body: stream(answer(request.postDataJSON())) });
  });
  return requests;
}

function answer({ messages, tools = [] }: { messages: Message[]; tools?: { function: { name: string } }[] }): Answer {
  const agent = tools.map((tool) => AGENTS[tool.function.name]).find(Boolean);
  if (!agent) throw new Error("A model request came from an agent the script does not know.");
  const turn = messages.findLastIndex((message) => message.role === "user");
  const results = messages.slice(turn).filter((message) => message.role === "tool").map((message) => message.content);
  return agent(messages[turn]!.content, results);
}

function stream(reply: Answer): string {
  const delta =
    "text" in reply
      ? { role: "assistant", content: `${DONE} ${reply.text}` }
      : {
          role: "assistant",
          tool_calls: [
            { index: 0, id: `call_${crypto.randomUUID()}`, type: "function", function: { name: reply.tool, arguments: JSON.stringify(reply.args) } },
          ],
        };
  const chunk = (choice: object) =>
    `data: ${JSON.stringify({ id: "e2e", object: "chat.completion.chunk", created: 0, model: "scripted", choices: [{ index: 0, ...choice }] })}\n\n`;
  return chunk({ delta, finish_reason: null }) + chunk({ delta: {}, finish_reason: "text" in reply ? "stop" : "tool_calls" }) + "data: [DONE]\n\n";
}

function find(text: string, pattern: RegExp): string {
  const match = pattern.exec(text);
  if (!match) throw new Error(`Nothing matches ${pattern} in: ${text}`);
  return match[0];
}
