import { z } from "zod";
import { consentEvent, listActivity, recordReported, toolEvent } from "@/lib/activity";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

/** Only names, fixed outcomes and a host: never arguments, results, chat text or keys. */
const Event = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("tool"),
    tool: z.string().regex(/^[a-z0-9_]{1,64}$/),
    outcome: z.enum(["done", "succeeded", "cancelled", "unknown", "error"]),
  }),
  z.object({
    kind: z.literal("consent"),
    /** The partner's host as the runtime names it, such as "openbank.example" or "127.0.0.1:3001". */
    peer_host: z.string().regex(/^[a-z0-9.-]{1,253}(:\d{1,5})?$/i),
    allowed: z.boolean(),
  }),
]);
const Body = z.object({ events: z.array(Event).min(1).max(20) });

/** The visitor's own log, oldest first, for the group and activity pages. */
export async function GET() {
  const { db, sessionId } = await visitorDemo();
  const events = await listActivity(db, sessionId);
  return Response.json({
    events: events.map(({ seq, actor, step, tool, effect, authorizedBy, outcome, ref, createdAt }) => ({
      seq, actor, step, tool, effect, authorizedBy, outcome, ref, createdAt,
    })),
  });
}

/** The page reports, at the end of each turn, what the agent runtime did in this visitor's browser (public/site.js). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Agent activity is reported by SplitFlow's own page only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected events: up to 20 tool calls or consent decisions.");
  }
  const { db, sessionId } = await visitorDemo();
  const events = body.data.events.map((report) =>
    report.kind === "tool" ? toolEvent(report.tool, report.outcome) : consentEvent(report.peer_host, report.allowed),
  );
  await recordReported(db, sessionId, events.filter((event) => event !== null));
  return new Response(null, { status: 204 });
}
