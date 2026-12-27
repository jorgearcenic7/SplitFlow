/** The cookie that keeps each visitor's suggested matches apart. Set by src/proxy.ts. */
export const SESSION_COOKIE = "openreceipts_demo";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_ID = /^[0-9a-f-]{36}$/;

export function isSessionId(value: string | undefined): value is string {
  return value !== undefined && SESSION_ID.test(value);
}

/** A new session cookie, HttpOnly, for a day. */
export function sessionCookie(id: string) {
  const secure = process.env.NODE_ENV === "production";
  return {
    name: SESSION_COOKIE,
    value: id,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  } as const;
}
