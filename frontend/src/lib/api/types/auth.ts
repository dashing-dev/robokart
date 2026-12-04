export interface LoginRequest {
  email: string;
  password: string;
}

/** Normalised frontend representation of Django's MeSerializer response. */
export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  roles: string[];
  permissions: string[];
  email_verified: boolean;
}

export interface BackendAuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  email_verified: boolean;
}

export function normaliseAuthUser(user: BackendAuthUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    display_name: user.name,
    roles: user.roles ?? [],
    permissions: user.permissions ?? [],
    email_verified: Boolean(user.email_verified),
  };
}
