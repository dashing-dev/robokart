"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiError } from "./errors";
import type { Result } from "./result";

export type ResourceState<T> =
  | { status: "loading" }
  | { status: "ok"; data: T }
  | { status: "error"; error: ApiError };

/** Loads a browser-side resource (authenticated reads). `reload` re-runs the fetcher. */
export function useResource<T>(fetcher: () => Promise<Result<T>>) {
  const [state, setState] = useState<ResourceState<T>>({ status: "loading" });
  const [token, setToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetcher().then((result) => {
      if (cancelled) return;
      setState(
        result.ok ? { status: "ok", data: result.data } : { status: "error", error: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
    // The fetcher is a stable module-level function; only `token` should retrigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setToken((n) => n + 1);
  }, []);

  return { state, reload };
}
