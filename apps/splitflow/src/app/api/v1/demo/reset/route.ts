import { cookies } from "next/headers";
import { getDb } from "@/db/client";
import { deleteSession } from "@/db/seed";
import { isSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";
import { apiError, isSameOrigin } from "@/lib/http";

/** Starts the visitor's demo over: deletes their session and gives them a new one, seeded on next use. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return apiError("FORBIDDEN", "The demo is reset on SplitFlow only.");
  }
  const jar = await cookies();
  const current = jar.get(SESSION_COOKIE)?.value;
  if (isSessionId(current)) {
    await deleteSession(await getDb(), current);
  }
  jar.set(sessionCookie(crypto.randomUUID()));
  return new Response(null, { status: 204 });
}
