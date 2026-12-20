import { getDb } from "@/db/client";
import { listGroups } from "@/lib/group-repository";

export const dynamic = "force-dynamic";

/** Every demo group with its members and expenses. All data is synthetic. */
export async function GET() {
  return Response.json({ groups: await listGroups(await getDb()), synthetic: true });
}
