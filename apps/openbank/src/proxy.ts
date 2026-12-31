import { NextResponse, type NextRequest } from "next/server";
import { frameCookie, readSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";

/** Gives a visitor without a demo session a new one, so they never see another visitor's accounts. */
export function proxy(request: NextRequest) {
  if (readSessionId(request.cookies)) {
    return NextResponse.next();
  }
  const id = crypto.randomUUID();
  // The route handlers and pages of this request read it too.
  request.cookies.set(SESSION_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(sessionCookie(id));
  const forFrame = frameCookie(id);
  if (forFrame) response.cookies.set(forFrame);
  return response;
}

export const config = {
  // Pages and the visitor-facing API. Not static files such as the bridge and runtime, nor the S2S API.
  matcher: ["/((?!_next/|api/v1/internal/|api/health|.*\\.).*)"],
};
