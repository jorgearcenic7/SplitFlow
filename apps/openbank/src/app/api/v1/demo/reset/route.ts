import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { deleteSession } from "@/db/seed";
import { isSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";
import { apiError, isSameOrigin } from "@/lib/http";
import { splitflowOrigin } from "@/lib/splitflow";

/**
 * Starts the visitor's demo bank over: deletes their session and gives them a new one, then goes back
 * to SplitFlow's `return_to` page, or to Tessel Bank's home. A form posts here, from Tessel Bank's page or from
 * SplitFlow's "Reset demo" button, so only those two origins may call it.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request) && request.headers.get("origin") !== splitflowOrigin()) {
    return apiError("FORBIDDEN", "The demo is reset from Tessel Bank or SplitFlow only.");
  }

  const jar = await cookies();
  const current = jar.get(SESSION_COOKIE)?.value;
  if (isSessionId(current)) {
    await deleteSession(await getDb(), current);
  }
  jar.set(sessionCookie(crypto.randomUUID()));

  const form = await request.formData().catch(() => null);
  const target = URL.parse(String(form?.get("return_to")));
  const location = target?.origin === splitflowOrigin() ? target.href : "/";
  return new Response(null, { status: 303, headers: { location } });
}
