import { useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { authApi } from "../services/auth/authApi";
import type { AuthUser, LoginPayload } from "../types/auth";
import {
  clearStoredAuth,
  readStoredAuth,
  saveStoredAuth,
} from "../utils/authStorage";
import { AuthContext } from "./AuthContextValue";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialAuth] = useState(() => readStoredAuth());
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [logout]);

  const login = async (credentials: LoginPayload): Promise<AuthUser> => {
    const data = await authApi.login(credentials);

    if (!data?.token) {
      throw new Error("Backend không trả về access token");
    }

    const userData: AuthUser = {
      id: data.id,
      identifier: data.identifier,
      fullName: data.fullName,
      phoneNumber: data.phoneNumber,
      cccd: data.cccd,
      healthRecordCode: data.healthRecordCode,
      role: data.role,
    };

    saveStoredAuth(data.token, userData);
    setToken(data.token);
    setUser(userData);

    return userData;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
