import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import type { Role } from "../types/auth";
import { isTokenExpiredOrMalformed, isValidRole } from "../utils/authStorage";

export default function RoleRoute({
  allowedRoles = [],
}: {
  allowedRoles?: Role[];
}) {
  const { token, user, isAuthenticated, clearSession } = useAuth();
  const tokenInvalid = isTokenExpiredOrMalformed(token);
  const roleInvalid = !user || !isValidRole(user.role);

  useEffect(() => {
    if ((tokenInvalid || roleInvalid) && (token || user)) {
      clearSession();
    }
  }, [tokenInvalid, roleInvalid, token, user, clearSession]);

  if (!isAuthenticated || !token || !user || tokenInvalid || roleInvalid) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
