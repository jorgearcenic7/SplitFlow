import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { deleteSession } from "@/db/seed";
import { isSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";
import { apiError } from "@/lib/http";
import { splitflowOrigin } from "@/lib/splitflow";

/**
 * Starts the visitor's demo bank over: deletes their session and gives them a new one, then goes back
 * to `return_to`. A form posts here, from OpenBank's page or from SplitFlow's "Reset demo" button, so
 * only those two origins may call it and send the visitor back.
 */
export async function POST(request: Request) {
  const own = new URL(request.url).origin;
  const allowed = [own, splitflowOrigin()];
  const origin = request.headers.get("origin");
  if (origin !== null && !allowed.includes(origin)) {
    return apiError("FORBIDDEN", "The demo is reset from OpenBank or SplitFlow only.");
  }

  const jar = await cookies();
  const current = jar.get(SESSION_COOKIE)?.value;
  if (isSessionId(current)) {
    await deleteSession(await getDb(), current);
  }
  jar.set(sessionCookie(crypto.randomUUID()));

  const form = await request.formData().catch(() => null);
  const target = new URL(String(form?.get("return_to") ?? "/"), own);
  const back = allowed.includes(target.origin) ? target : new URL("/", own);
  return new Response(null, { status: 303, headers: { location: back.href } });
}
