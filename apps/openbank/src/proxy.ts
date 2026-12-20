import { NextResponse, type NextRequest } from "next/server";
import { isSessionId, SESSION_COOKIE, SESSION_TTL_MS } from "@/lib/demo-session";

/** Gives a visitor without a demo session a new one, so they never see another visitor's accounts. */
export function proxy(request: NextRequest) {
  if (isSessionId(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const id = crypto.randomUUID();
  // The route handlers and pages of this request read it too.
  request.cookies.set(SESSION_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE, id, {
    httpOnly: true,
    // SameSite=None lets the bridge's hidden frame on SplitFlow read the same session as OpenBank's window.
    sameSite: secure ? "none" : "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return response;
}

export const config = {
  // Pages and the API. Not static files such as the bridge and runtime, and not the health check.
  matcher: ["/((?!_next/|api/health|.*\\.).*)"],
};
