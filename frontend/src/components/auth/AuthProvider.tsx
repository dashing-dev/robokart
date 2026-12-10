"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getMe, login as apiLogin, logout as apiLogout } from "@/lib/api/repositories/auth";
import type { ApiError } from "@/lib/api/errors";
import type { AuthUser, LoginRequest } from "@/lib/api/types/auth";

/**
 * Session state for the account area only. It is mounted by /login and /account, not the whole
 * site, so public pages never call /auth/me/. The session itself is an HTTP-only cookie managed
 * by the backend; nothing sensitive is stored in the browser by this code. Route guards built on
 * this are UX only: the backend enforces permissions on every protected endpoint.
 */
type Session =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; user: AuthUser }
  | { status: "error" }; // /auth/me/ could not be reached (not the same as "signed out")

interface AuthContextValue {
  session: Session;
  signIn: (request: LoginRequest) => Promise<{ ok: true } | { ok: false; error: ApiError }>;
  signOut: () => Promise<void>;
  /** Called by data views when the backend answers 401, so the UI reflects the expired session. */
  markExpired: () => void;
  retry: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading" });
  const [token, setToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void getMe().then((result) => {
      if (cancelled) return;
      if (result.ok) setSession({ status: "authenticated", user: result.data });
      else if (result.error.isUnauthenticated || result.error.isForbidden) setSession({ status: "anonymous" });
      else setSession({ status: "error" });
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const signIn = useCallback<AuthContextValue["signIn"]>(async (request) => {
    const result = await apiLogin(request);
    if (!result.ok) return { ok: false, error: result.error };
    // Re-read the session from the backend rather than trusting the login response shape (R13).
    const me = await getMe();
    setSession(
      me.ok
        ? { status: "authenticated", user: me.data }
        : { status: "authenticated", user: result.data },
    );
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout(); // Even if this fails the UI signs out locally; the cookie expires server-side.
    setSession({ status: "anonymous" });
  }, []);

  const markExpired = useCallback(() => setSession({ status: "anonymous" }), []);
  const retry = useCallback(() => {
    setSession({ status: "loading" });
    setToken((n) => n + 1);
  }, []);

  const value = useMemo(
    () => ({ session, signIn, signOut, markExpired, retry }),
    [session, signIn, signOut, markExpired, retry],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
}
