import { listGroups } from "@/lib/group-repository";
import { visitorDemo } from "@/lib/visitor";

export const dynamic = "force-dynamic";

/** The visitor's demo groups with their members and expenses. All data is synthetic. */
export async function GET() {
  const { db, sessionId } = await visitorDemo();
  return Response.json({ groups: await listGroups(db, sessionId), synthetic: true });
}
