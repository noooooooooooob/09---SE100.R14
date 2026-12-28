import { useState, useEffect, useCallback, useRef } from "react";
import type { ReactNode } from "react";
import { authApi } from "../services/auth/authApi";
import type { AuthUser, LoginPayload } from "../types/auth";
import {
  clearStoredAuth,
  readStoredAuth,
  saveStoredAuth,
  TOKEN_STORAGE_KEY,
} from "../utils/authStorage";
import { AuthContext } from "./AuthContextValue";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialAuth] = useState(() => readStoredAuth());
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [user, setUser] = useState<AuthUser | null>(initialAuth.user);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const logoutPending = useRef(false);

  const clearSession = useCallback(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken || storedToken === token) clearStoredAuth();
    setToken(null);
    setUser(null);
    setLogoutError("");
  }, [token]);

  const logout = useCallback(async () => {
    const replacedManagerSession = user?.role === "QUAN_LY" && token !== localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || replacedManagerSession) {
      clearSession();
      return true;
    }
    if (logoutPending.current) return false;
    logoutPending.current = true;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await authApi.logout(token);
      clearSession();
      return true;
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : "Chưa thể đăng xuất. Vui lòng thử lại.");
      return false;
    } finally {
      logoutPending.current = false;
      setLoggingOut(false);
    }
  }, [token, user?.role, clearSession]);

  useEffect(() => {
    window.addEventListener("auth:unauthorized", clearSession);
    return () => window.removeEventListener("auth:unauthorized", clearSession);
  }, [clearSession]);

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
        clearSession,
        loggingOut,
        logoutError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
