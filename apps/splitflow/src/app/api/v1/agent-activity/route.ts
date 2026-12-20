import { z } from "zod";
import { consentEvent, isKnownTool, recordReported, toolEvent } from "@/lib/activity";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

/** Only names, fixed outcomes and an origin: never arguments, results, chat text or keys. */
const Body = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("tool"),
    tool: z.string().regex(/^[a-z0-9_]{1,64}$/),
    outcome: z.enum(["done", "succeeded", "cancelled", "unknown", "error"]),
  }),
  z.object({
    kind: z.literal("consent"),
    peer_origin: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
    allowed: z.boolean(),
  }),
]);

/** The page reports what the agent runtime did in this visitor's browser (public/site.js). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Agent activity is reported by SplitFlow's own page only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected a tool call or a consent decision.");
  }
  const report = body.data;
  if (report.kind === "tool" && !isKnownTool(report.tool)) {
    return new Response(null, { status: 204 });
  }
  const { db, sessionId } = await visitorDemo();
  await recordReported(
    db,
    sessionId,
    report.kind === "tool" ? toolEvent(report.tool, report.outcome) : consentEvent(report.peer_origin, report.allowed),
  );
  return new Response(null, { status: 204 });
}
