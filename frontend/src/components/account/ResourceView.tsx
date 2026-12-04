"use client";

import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import type { ResourceState } from "@/lib/api/useResource";
import { useAuth } from "../auth/AuthProvider";

/**
 * Standard loading / expired-session / forbidden / not-found / error handling for account data.
 * A 401 flips the session to signed-out so the shell redirects to /login; a 403 is shown as
 * "not available for your account" (the backend decides who sees what).
 */
export function ResourceView<T>({
  state,
  reload,
  children,
  errorTitle,
  unavailableTitle = "This isn't available for your account.",
}: {
  state: ResourceState<T>;
  reload: () => void;
  children: (data: T) => ReactNode;
  errorTitle: string;
  unavailableTitle?: string;
}) {
  const { markExpired } = useAuth();
  const expired = state.status === "error" && state.error.isUnauthenticated;
  useEffect(() => {
    if (expired) markExpired();
  }, [expired, markExpired]);

  if (state.status === "loading") {
    return (
      <div>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="mt-3 h-16 w-full" />
        <span className="sr-only" role="status">
          Loading
        </span>
      </div>
    );
  }
  if (state.status === "error") {
    if (expired) return null;
    if (state.error.isForbidden || state.error.isNotFound) {
      return (
        <EmptyState title={unavailableTitle}>
          If you think this is a mistake, please contact Robokart.
        </EmptyState>
      );
    }
    return (
      <ErrorState
        title={errorTitle}
        action={
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        }
      />
    );
  }
  return <>{children(state.data)}</>;
}
