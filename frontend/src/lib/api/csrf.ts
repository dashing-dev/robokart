/**
 * Django CSRF bootstrap. The backend deliberately marks csrftoken HttpOnly, so the browser
 * cannot read document.cookie. Instead, GET /auth/csrf/ returns the masked token in JSON.
 */
export async function fetchCsrfToken(apiBaseUrl: string): Promise<string> {
  const base = apiBaseUrl.replace(/\/+$/, "");
  const response = await fetch(`${base}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Unable to initialise CSRF protection (HTTP ${response.status}).`);
  }
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || typeof (data as { csrf_token?: unknown }).csrf_token !== "string") {
    throw new Error("The CSRF endpoint returned an invalid response.");
  }
  return (data as { csrf_token: string }).csrf_token;
}
