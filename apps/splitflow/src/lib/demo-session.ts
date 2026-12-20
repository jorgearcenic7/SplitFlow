/** The cookie that gives each visitor their own copy of the demo. Set by src/proxy.ts. */
export const SESSION_COOKIE = "splitflow_demo";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_ID = /^[0-9a-f-]{36}$/;

export function isSessionId(value: string | undefined): value is string {
  return value !== undefined && SESSION_ID.test(value);
}

/** A new session cookie: HttpOnly, first-party, for a day. */
export function sessionCookie(id: string) {
  return {
    name: SESSION_COOKIE,
    value: id,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  } as const;
}
