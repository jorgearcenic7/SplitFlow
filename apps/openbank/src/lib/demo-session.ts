/** The cookie that gives each visitor their own copy of the demo bank. Set by src/proxy.ts. */
export const SESSION_COOKIE = "openbank_demo";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_ID = /^[0-9a-f-]{36}$/;

export function isSessionId(value: string | undefined): value is string {
  return value !== undefined && SESSION_ID.test(value);
}

/**
 * A new session cookie, HttpOnly, for a day. In production it is SameSite=None so the bridge's hidden
 * frame on SplitFlow reads the same session as Tessel Bank's own window.
 */
export function sessionCookie(id: string) {
  const secure = process.env.NODE_ENV === "production";
  return {
    name: SESSION_COOKIE,
    value: id,
    httpOnly: true,
    sameSite: secure ? "none" : "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  } as const;
}
