export type FieldErrors = Record<string, string[]>;

/**
 * Error shape agreed in the shared brief (Part C §11):
 * { detail: string, code: string, errors?: { field: string[] } }
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldErrors;

  constructor(opts: { status: number; code: string; detail: string; fieldErrors?: FieldErrors }) {
    super(opts.detail);
    this.name = "ApiError";
    this.status = opts.status;
    this.code = opts.code;
    this.fieldErrors = opts.fieldErrors ?? {};
  }

  get isValidation(): boolean {
    return this.code === "validation_error";
  }
  get isUnauthenticated(): boolean {
    return this.status === 401;
  }
  get isForbidden(): boolean {
    return this.status === 403;
  }
  get isNotFound(): boolean {
    return this.status === 404;
  }
  get isRateLimited(): boolean {
    return this.status === 429;
  }
  get isNetwork(): boolean {
    return this.status === 0;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

const GENERIC_DETAIL = "Something went wrong. Please try again.";

/**
 * Flattens field errors into dotted keys. Accepts the flat shape from the brief
 * ({ email: ["..."] }) and tolerates nested serializer errors
 * ({ customer: { email: ["..."] } } -> "customer.email", { items: [{ quantity: ["..."] }] } -> "items.0.quantity").
 */
function toFieldErrors(value: unknown): FieldErrors {
  const out: FieldErrors = {};
  const walk = (node: unknown, path: string, depth: number) => {
    if (depth > 4) return;
    if (typeof node === "string") {
      if (path) (out[path] ??= []).push(node);
    } else if (Array.isArray(node)) {
      node.forEach((item, index) => {
        if (typeof item === "string") {
          if (path) (out[path] ??= []).push(item);
        } else if (item && typeof item === "object") {
          walk(item, path ? `${path}.${index}` : String(index), depth + 1);
        }
      });
    } else if (node && typeof node === "object") {
      for (const [key, child] of Object.entries(node)) {
        walk(child, path ? `${path}.${key}` : key, depth + 1);
      }
    }
  };
  if (value && typeof value === "object" && !Array.isArray(value)) walk(value, "", 0);
  return out;
}

/** Convert a non-OK Response into an ApiError. Never exposes raw bodies beyond the agreed fields. */
export async function parseApiError(res: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const detail =
    typeof record.detail === "string" && record.detail ? record.detail : GENERIC_DETAIL;
  const code = typeof record.code === "string" && record.code ? record.code : `http_${res.status}`;
  return new ApiError({
    status: res.status,
    code,
    detail,
    fieldErrors: toFieldErrors(record.errors),
  });
}

export function networkError(): ApiError {
  return new ApiError({
    status: 0,
    code: "network_error",
    detail: "We couldn't reach the server. Check your connection and try again.",
  });
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return networkError();
}
