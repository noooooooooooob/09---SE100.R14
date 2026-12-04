import { useContext } from "react";
import { AuthContext } from "../context/AuthContextValue";
import type { AuthContextValue } from "../context/AuthContextValue";

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return context;
}
