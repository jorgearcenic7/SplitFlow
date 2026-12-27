import { NextResponse, type NextRequest } from "next/server";
import { isSessionId, SESSION_COOKIE, sessionCookie } from "@/lib/demo-session";

/** Gives a visitor without a demo session a new one, so they never see another visitor's matches. */
export function proxy(request: NextRequest) {
  if (isSessionId(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const id = crypto.randomUUID();
  // The route handlers and pages of this request read it too.
  request.cookies.set(SESSION_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(sessionCookie(id));
  return response;
}

export const config = {
  // Pages and the visitor-facing API. Not static files such as the bridge and runtime, nor the public receipts.
  matcher: ["/((?!_next/|api/v1/demo/|api/health|.*\\.).*)"],
};
