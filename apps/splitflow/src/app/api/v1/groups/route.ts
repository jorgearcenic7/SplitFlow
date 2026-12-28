import { z } from "zod";
import { createGroup, listGroups } from "@/lib/group-repository";
import { DEMO_MEMBERS } from "@/lib/groups";
import { apiError, isSameOrigin } from "@/lib/http";
import { visitorDemo } from "@/lib/visitor";

export const dynamic = "force-dynamic";

/** The visitor's demo groups with their members and expenses. All data is synthetic. */
export async function GET() {
  const { db, sessionId } = await visitorDemo();
  return Response.json({ groups: await listGroups(db, sessionId), synthetic: true });
}

const Body = z.object({
  name: z.string().trim().min(1).max(60),
  member_ids: z.array(z.string()).max(DEMO_MEMBERS.length),
});

/** Creates an empty group with some of the demo's people. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "Groups are created on SplitFlow only.");
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return apiError("INVALID_REQUEST", "Expected name and member_ids.");
  }
  const members = DEMO_MEMBERS.filter((m) => body.data.member_ids.includes(m.id));
  if (members.length < 2) {
    return apiError("RULE_BROKEN", "A group needs at least two of the demo's people.");
  }
  const { db, sessionId } = await visitorDemo();
  return Response.json({ group: await createGroup(db, sessionId, body.data.name, members) }, { status: 201 });
}
