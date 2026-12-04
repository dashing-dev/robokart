/**
 * The post-login redirect target comes from the URL (?next=), so it is untrusted. Only a
 * same-site absolute path is allowed: it must start with a single "/", must not be protocol-
 * relative ("//host"), must not contain a backslash or control characters, and must not point
 * back at the login page. Anything else falls back to the account page.
 */
export const DEFAULT_AFTER_LOGIN = "/account";

export function safeNext(value: string | string[] | null | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || typeof raw !== "string") return DEFAULT_AFTER_LOGIN;
  if (raw.length > 300) return DEFAULT_AFTER_LOGIN;
  if (!raw.startsWith("/") || raw.startsWith("//")) return DEFAULT_AFTER_LOGIN;
  // eslint-disable-next-line no-control-regex
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return DEFAULT_AFTER_LOGIN;
  if (raw === "/login" || raw.startsWith("/login?") || raw.startsWith("/login/")) {
    return DEFAULT_AFTER_LOGIN;
  }
  return raw;
}

export function loginHref(next: string): string {
  return `/login?next=${encodeURIComponent(safeNext(next))}`;
}
