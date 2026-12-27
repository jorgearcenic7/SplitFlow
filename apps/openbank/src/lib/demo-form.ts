import { apiError, isSameOrigin } from "./http";
import { splitflowOrigin } from "./splitflow";

/** Refuses a demo form posted from anywhere but Tessel Bank's page or SplitFlow. null when it may go on. */
export function refuseOtherSites(request: Request): Response | null {
  if (isSameOrigin(request) || request.headers.get("origin") === splitflowOrigin()) return null;
  return apiError("FORBIDDEN", "The demo is changed from Tessel Bank or SplitFlow only.");
}

/** Sends the visitor back to SplitFlow's `return_to` page, or to Tessel Bank's home. */
export async function redirectBack(request: Request): Promise<Response> {
  const form = await request.formData().catch(() => null);
  const target = URL.parse(String(form?.get("return_to")));
  const location = target?.origin === splitflowOrigin() ? target.href : "/";
  return new Response(null, { status: 303, headers: { location } });
}
