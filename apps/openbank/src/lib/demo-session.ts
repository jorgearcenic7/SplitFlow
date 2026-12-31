/** The cookie that gives each visitor their own copy of the demo bank. Set by src/proxy.ts. */
export const SESSION_COOKIE = "openbank_demo";
/** The same session for the bridge's frame when the browser blocks third-party cookies. Partitioned: only the frame on that one site gets it. */
const FRAME_COOKIE = "openbank_demo_frame";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_ID = /^[0-9a-f-]{36}$/;

export function isSessionId(value: string | undefined): value is string {
  return value !== undefined && SESSION_ID.test(value);
}

interface CookieReader {
  get(name: string): { value: string } | undefined;
}

/** The visitor's session. The shared cookie wins, so the frame follows Tessel Bank's window wherever the browser allows it. */
export function readSessionId(cookies: CookieReader): string | undefined {
  return [SESSION_COOKIE, FRAME_COOKIE].map((name) => cookies.get(name)?.value).find(isSessionId);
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

/** The copy a browser that blocks third-party cookies still keeps for the frame. null where cookies are not Secure, which it requires. */
export function frameCookie(id: string) {
  const cookie = sessionCookie(id);
  return cookie.secure ? { ...cookie, name: FRAME_COOKIE, partitioned: true } : null;
}
