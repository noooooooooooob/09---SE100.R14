import { createContext } from "react";
import type { AuthUser, LoginPayload } from "../types/auth";

export interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (credentials: LoginPayload) => Promise<AuthUser>;
  logout: () => Promise<boolean>;
  clearSession: () => void;
  loggingOut: boolean;
  logoutError: string;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
