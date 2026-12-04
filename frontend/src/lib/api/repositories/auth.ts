import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import { settle, type Result } from "../result";
import { normaliseAuthUser, type AuthUser, type BackendAuthUser, type LoginRequest } from "../types/auth";
import { isMockMode } from "@/lib/config/env";

/** POST /auth/login/. Never retried. Shapes UNVERIFIED (R13). The password is sent once, in the body. */
export function login(request: LoginRequest): Promise<Result<AuthUser>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockLogin(request)));
  return settle(apiRequest<BackendAuthUser>(endpoints.authLogin, { method: "POST", body: request }).then(normaliseAuthUser));
}

export function logout(): Promise<Result<void>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockLogout()));
  return settle(apiRequest<void>(endpoints.authLogout, { method: "POST" }));
}

/** GET /auth/me/. A 401 means "not signed in" and is handled by the caller, not treated as a failure. */
export function getMe(): Promise<Result<AuthUser>> {
  if (isMockMode) return settle(import("../adapters/mock").then((m) => m.mockMe()));
  return settle(apiRequest<BackendAuthUser>(endpoints.authMe, { revalidate: false, retries: 1 }).then(normaliseAuthUser));
}
