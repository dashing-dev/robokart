/**
 * Central environment access. NEXT_PUBLIC_* values are inlined at build time, so they must be
 * referenced as literal `process.env.NEXT_PUBLIC_X` expressions (no dynamic lookups).
 * Never put secrets in NEXT_PUBLIC_* variables.
 */

export const isMockMode = process.env.NEXT_PUBLIC_API_MODE === "mock";

/**
 * The community submission form is shown only when this is "true". The brief says the form appears
 * "if enabled by the API" (§7) and there is no way to discover that, so it is an explicit switch.
 */
export const COMMUNITY_SUBMISSIONS_ENABLED =
  process.env.NEXT_PUBLIC_COMMUNITY_SUBMISSIONS_ENABLED === "true";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

/**
 * Base URL of the Django API for the current runtime.
 * - Browser: NEXT_PUBLIC_API_BASE_URL (may be relative, e.g. "/api/v1", when proxied same-origin).
 * - Server: API_INTERNAL_BASE_URL (server only), falling back to the public URL if it is absolute.
 */
export function getApiBaseUrl(): string {
  const isServer = typeof window === "undefined";
  // Read lazily (still a literal `process.env.NEXT_PUBLIC_*` expression, so Next inlines it).
  const publicUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const candidate = isServer ? (process.env.API_INTERNAL_BASE_URL ?? publicUrl) : publicUrl;

  if (!candidate) {
    throw new ConfigError("NEXT_PUBLIC_API_BASE_URL is not set. See .env.example.");
  }
  if (isServer && candidate.startsWith("/")) {
    throw new ConfigError(
      "API_INTERNAL_BASE_URL must be set to an absolute URL when NEXT_PUBLIC_API_BASE_URL is relative.",
    );
  }
  return candidate.replace(/\/+$/, "");
}
