/** The cookie that gives each visitor their own copy of the demo bank. Set by src/proxy.ts. */
export const SESSION_COOKIE = "openbank_demo";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SESSION_ID = /^[0-9a-f-]{36}$/;

export function isSessionId(value: string | undefined): value is string {
  return value !== undefined && SESSION_ID.test(value);
}
