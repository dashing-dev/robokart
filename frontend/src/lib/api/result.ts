import { toApiError, type ApiError } from "./errors";

/**
 * Repositories return a Result so pages can render designed error/empty states
 * instead of crashing when the API is down or not built yet.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export async function settle<T>(promise: Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await promise };
  } catch (error) {
    return { ok: false, error: toApiError(error) };
  }
}
