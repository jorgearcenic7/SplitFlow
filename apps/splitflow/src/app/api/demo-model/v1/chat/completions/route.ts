import { demoReply, DemoRequest, type DemoReply } from "@/lib/demo-model";

/**
 * The scripted model of the keyless demo, in the OpenAI chat completions format. Every site's
 * manifest names it as their mock router. It is public and stateless: it reads no cookies, stores
 * nothing, calls no provider and refuses any request that carries a key.
 */

const MODEL = "splitflow-demo-script";
const MAX_BODY_CHARS = 200_000;
/** No Authorization here, so a browser never sends a key to it from another origin. */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  if (request.headers.has("authorization")) {
    return refuse(400, "The scripted demo takes no key. Send your key to your AI provider only.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) {
    return refuse(413, "This chat is too long for the scripted demo. Start a new chat.");
  }
  const body = DemoRequest.safeParse(parseJson(text));
  if (!body.success) {
    return refuse(400, "Expected an OpenAI chat completions request.");
  }
  return new Response(toEventStream(demoReply(body.data)), {
    headers: { ...CORS, "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
  });
}

function refuse(status: number, message: string) {
  return new Response(message, { status, headers: { ...CORS, "Content-Type": "text/plain" } });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function toEventStream(reply: DemoReply): string {
  const delta = "text" in reply
    ? { content: reply.text }
    : {
        tool_calls: reply.calls.map(({ name, args }, index) => ({
          index,
          id: `call_${crypto.randomUUID()}`,
          type: "function",
          function: { name, arguments: JSON.stringify(args) },
        })),
      };
  const chunk = {
    id: `chatcmpl-${crypto.randomUUID()}`,
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: MODEL,
    choices: [{ index: 0, delta: { role: "assistant", ...delta }, finish_reason: "text" in reply ? "stop" : "tool_calls" }],
  };
  return `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`;
}
