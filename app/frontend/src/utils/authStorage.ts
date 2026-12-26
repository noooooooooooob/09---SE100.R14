import type { AuthUser, Role } from "../types/auth";

export const TOKEN_STORAGE_KEY = "ehr_access_token";
export const USER_STORAGE_KEY = "ehr_auth_user";

const VALID_ROLES: ReadonlySet<string> = new Set<Role>([
  "NGUOI_DAN",
  "BAC_SI",
  "QUAN_LY",
]);

export function isValidRole(role: unknown): role is Role {
  return typeof role === "string" && VALID_ROLES.has(role);
}

function activeClaims(token: string | null) {
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) {
      return null;
    }

    const normalizedBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const paddedBase64 = normalizedBase64.padEnd(
      Math.ceil(normalizedBase64.length / 4) * 4,
      "="
    );

    const payload = JSON.parse(atob(paddedBase64)) as { exp?: unknown; managerSession?: unknown };
    if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
      return null;
    }

    return Date.now() < payload.exp * 1000 ? payload : null;
  } catch {
    return null;
  }
}

export function isTokenExpiredOrMalformed(token: string | null): boolean {
  return activeClaims(token) === null;
}

export function readStoredAuth(): {
  token: string | null;
  user: AuthUser | null;
} {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);

  const claims = activeClaims(token);
  // A second tab can open between the manager token and user writes.
  if (!rawUser && typeof claims?.managerSession === "string") {
    return { token: null, user: null };
  }

  if (!token || !rawUser || !claims) {
    clearStoredAuth();
    return { token: null, user: null };
  }

  try {
    const parsed = JSON.parse(rawUser) as Partial<AuthUser> | null;
    if (!parsed || typeof parsed.id !== "string" || !isValidRole(parsed.role)) {
      clearStoredAuth();
      return { token: null, user: null };
    }
    return { token, user: parsed as AuthUser };
  } catch {
    clearStoredAuth();
    return { token: null, user: null };
  }
}

export function saveStoredAuth(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export const SHARED_RECORD_SESSION_PREFIX = "doctor_shared_records_session_v1";

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(SHARED_RECORD_SESSION_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors.
  }
}
