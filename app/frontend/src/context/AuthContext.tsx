import { useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { authApi } from "../services/auth/authApi";
import type { AuthUser, LoginPayload } from "../types/auth";
import {
  clearStoredAuth,
  readStoredAuth,
  saveStoredAuth,
  TOKEN_STORAGE_KEY,
  isTokenExpiredOrMalformed,
} from "../utils/authStorage";
import { AuthContext } from "./AuthContextValue";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialAuth] = useState(() => readStoredAuth());
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);

  const clear = useCallback(() => {
    if (user?.role !== "QUAN_LY" || localStorage.getItem(TOKEN_STORAGE_KEY) === token) clearStoredAuth();
    setToken(null);
    setUser(null);
  }, [token, user?.role]);

  const logout = useCallback(() => {
    if (user?.role === "QUAN_LY" && token && token === readStoredAuth().token) {
      void fetch((import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8081") + "/api/v1/auth/logout", {
        method: "POST", headers: { Authorization: "Bearer " + token }, keepalive: true,
      }).catch(() => undefined);
    }
    clear();
  }, [token, user?.role, clear]);

  useEffect(() => {
    window.addEventListener("auth:unauthorized", clear);
    return () => window.removeEventListener("auth:unauthorized", clear);
  }, [clear]);

  useEffect(() => {
    if (user?.role !== "QUAN_LY" || !token) return;
    const sync = () => {
      if (token !== localStorage.getItem(TOKEN_STORAGE_KEY) || isTokenExpiredOrMalformed(token)) {
        setToken(null);
        setUser(null);
      }
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    const timer = window.setInterval(sync, 15000);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      window.clearInterval(timer);
    };
  }, [token, user?.role]);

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
