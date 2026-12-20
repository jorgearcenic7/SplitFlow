import { NextResponse, type NextRequest } from "next/server";
import { isSessionId, SESSION_COOKIE, SESSION_TTL_MS } from "@/lib/demo-session";

/** Gives a visitor without a demo session a new one, so they never see another visitor's data. */
export function proxy(request: NextRequest) {
  if (isSessionId(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const id = crypto.randomUUID();
  // The route handlers and pages of this request read it too.
  request.cookies.set(SESSION_COOKIE, id);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return response;
}

export const config = {
  // Pages and the visitor-facing API. Not static files, and not the S2S API, which has no visitor.
  matcher: ["/((?!_next/|api/v1/internal/|api/health|.*\\.).*)"],
};
