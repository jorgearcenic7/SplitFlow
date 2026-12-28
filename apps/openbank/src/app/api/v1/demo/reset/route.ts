import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { deleteSession } from "@/db/seed";
import { redirectBack, refuseOtherSites } from "@/lib/demo-form";
import { isSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";

/**
 * Starts the visitor's demo bank over: deletes their session and gives them a new one, then goes back
 * to SplitFlow's `return_to` page, or to Tessel Bank's home. A form posts here, from Tessel Bank's page or from
 * SplitFlow's "Reset demo" button, so only those two origins may call it.
 */
export async function POST(request: Request) {
  const refused = refuseOtherSites(request);
  if (refused) return refused;

  const jar = await cookies();
  const current = jar.get(SESSION_COOKIE)?.value;
  if (isSessionId(current)) {
    await deleteSession(await getDb(), current);
  }
  jar.set(sessionCookie(crypto.randomUUID()));

  return redirectBack(request);
}
