import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import RoleLayout from "../components/layout/RoleLayout";
import { useAuth } from "../hooks/useAuth";
import CitizenDashboardPage from "../modules/citizen/pages/CitizenDashboardPage";
import CitizenLayout from "../modules/citizen/CitizenLayout";
import PackageCatalogPage from "../modules/citizen/pages/PackageCatalogPage";
import PackageDetailPage from "../modules/citizen/pages/PackageDetailPage";
import CitizenProfilePage from "../modules/citizen/pages/CitizenProfilePage";
import DoctorReceptionPage from "../modules/doctor/pages/DoctorReceptionPage";
import ManagerDashboardPage from "../modules/manager/pages/ManagerDashboardPage";
import ChangePasswordPage from "../pages/auth/ChangePasswordPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import UnauthorizedPage from "../pages/system/UnauthorizedPage";
import AppointmentsPage from "../modules/citizen/pages/AppointmentsPage";
import CitizenHealthRecordPage from "../modules/citizen/pages/CitizenHealthRecordPage";
import CitizenSharePage from "../modules/citizen/pages/CitizenSharePage";
import CitizenBookingPage from "../modules/citizen/pages/CitizenBookingPage";
import type { Role } from "../types/auth";
import { isTokenExpiredOrMalformed, isValidRole } from "../utils/authStorage";
import RoleRoute from "./RoleRoute";

const DEFAULT_ROUTES: Record<Role, string> = {
  NGUOI_DAN: "/citizen/dashboard",
  BAC_SI: "/doctor/reception",
  QUAN_LY: "/manager/dashboard",
};

function HomeRedirect() {
  const { token, isAuthenticated, user, logout } = useAuth();
  const invalidSession =
    !isAuthenticated ||
    !token ||
    !user ||
    isTokenExpiredOrMalformed(token) ||
    !isValidRole(user.role);

  useEffect(() => {
    if (invalidSession && (token || user)) {
      logout();
    }
  }, [invalidSession, token, user, logout]);

  if (invalidSession) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={DEFAULT_ROUTES[user.role]} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* PUBLIC */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* AUTHENTICATED SHARED */}
      <Route
        element={
          <RoleRoute allowedRoles={["NGUOI_DAN", "BAC_SI", "QUAN_LY"]} />
        }
      >
        <Route path="/change-password" element={<ChangePasswordPage />} />
      </Route>

      {/* CITIZEN AREA (A1) */}
      <Route element={<RoleRoute allowedRoles={["NGUOI_DAN"]} />}>
        <Route element={<CitizenLayout />}>
          <Route path="/citizen/dashboard" element={<CitizenDashboardPage />} />
          <Route path="/citizen/profile" element={<CitizenProfilePage />} />
          <Route path="/citizen/packages" element={<PackageCatalogPage />} />
          <Route path="/citizen/packages/:code" element={<PackageDetailPage />} />
          <Route path="/citizen/appointments" element={<AppointmentsPage />} />
          <Route path="/citizen/book-appointment" element={<CitizenBookingPage />} />
          <Route path="/citizen/health-record" element={<CitizenHealthRecordPage />} />
          <Route path="/citizen/share" element={<CitizenSharePage />} />
        </Route>
      </Route>

      {/* DOCTOR AREA (A2) */}
      <Route element={<RoleRoute allowedRoles={["BAC_SI"]} />}>
        <Route element={<RoleLayout panelTitle="Bác sĩ" />}>
          <Route path="/doctor/reception" element={<DoctorReceptionPage />} />
        </Route>
      </Route>

      {/* MANAGER AREA (A3) */}
      <Route element={<RoleRoute allowedRoles={["QUAN_LY"]} />}>
        <Route element={<RoleLayout panelTitle="Quản lý" />}>
          <Route path="/manager/dashboard" element={<ManagerDashboardPage />} />
        </Route>
      </Route>

      {/* SYSTEM */}
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
