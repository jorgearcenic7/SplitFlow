/** Calls SplitFlow's API from the page. Throws with a readable message when it fails. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  }).catch(() => {
    throw new Error("SplitFlow could not be reached. Check your connection and try again.");
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error?.message ?? `SplitFlow answered ${response.status}.`);
  }
  return body as T;
}
