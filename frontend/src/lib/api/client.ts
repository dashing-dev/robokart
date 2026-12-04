import { getApiBaseUrl } from "@/lib/config/env";
import { fetchCsrfToken } from "./csrf";
import { ApiError, networkError, parseApiError } from "./errors";

/**
 * The ONLY module that calls fetch. Everything else goes through repositories -> apiRequest.
 *
 * Rules:
 * - GETs are retried (bounded) on network errors / timeouts / 5xx. Writes are NEVER auto-retried.
 * - Cookies are sent from the browser (credentials: "include"). Unsafe methods also send the CSRF
 *   header read from the CSRF cookie (see csrf.ts, PROPOSED names, R22). This is the only place
 *   that does it.
 */

type Primitive = string | number | boolean;
export type Query = Record<string, Primitive | null | undefined>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  /** Next.js ISR seconds for server-side GETs. `false` = never cache. Default 60. */
  revalidate?: number | false;
  /** Next.js cache tags for on-demand revalidation. */
  tags?: string[];
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Retry count for GETs only. Default 2. */
  retries?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 250;

function buildUrl(path: string, query?: Query): string {
  const base = getApiBaseUrl();
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function combineSignals(timeoutMs: number, external?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return external ? AbortSignal.any([timeout, external]) : timeout;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const isRead = method === "GET";
  const maxRetries = isRead ? (options.retries ?? DEFAULT_RETRIES) : 0;
  const url = buildUrl(path, options.query);
  const isBrowser = typeof window !== "undefined";

  const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
  let body: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  if (isBrowser && !isRead) {
    // csrftoken is HttpOnly in Django settings. Fetch the masked token from the JSON endpoint
    // before every write; this also handles Django rotating the token after login.
    const token = await fetchCsrfToken(getApiBaseUrl());
    headers["X-CSRFToken"] = token;
  }

  const init: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    method,
    headers,
    body,
    credentials: isBrowser ? "include" : undefined,
  };
  if (isRead) {
    if (options.revalidate === false) {
      init.cache = "no-store";
    } else {
      init.next = { revalidate: options.revalidate ?? 60, tags: options.tags };
    }
  } else {
    init.cache = "no-store";
  }

  let lastError: ApiError | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) await sleep(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));

    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        signal: combineSignals(options.timeoutMs ?? DEFAULT_TIMEOUT_MS, options.signal),
      });
    } catch {
      // Caller-initiated abort: surface immediately, don't retry.
      if (options.signal?.aborted) throw networkError();
      lastError = networkError();
      continue;
    }

    if (res.ok) {
      if (res.status === 204) return undefined as T;
      try {
        return (await res.json()) as T;
      } catch {
        throw new ApiError({
          status: res.status,
          code: "invalid_response",
          detail: "The server sent a response we couldn't read.",
        });
      }
    }

    const error = await parseApiError(res);
    if (res.status >= 500 && attempt < maxRetries) {
      lastError = error;
      continue;
    }
    throw error;
  }

  throw lastError ?? networkError();
}
