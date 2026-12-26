import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import CitizenDashboardPage from "../modules/citizen/dashboard/pages/CitizenDashboardPage";
import CitizenLayout from "../modules/citizen/CitizenLayout";
import PackageCatalogPage from "../modules/citizen/uc04_view_screening_packages/pages/PackageCatalogPage";
import PackageDetailPage from "../modules/citizen/uc04_view_screening_packages/pages/PackageDetailPage";
import CitizenProfilePage from "../modules/citizen/uc03_update_personal_info/pages/CitizenProfilePage";
import DoctorLayout from "../modules/doctor/DoctorLayout";
import DoctorReceptionPage from "../modules/doctor/pages/DoctorReceptionPage";
import ManagerDashboardPage from "../modules/manager/pages/ManagerDashboardPage";
import ReviewManagementPage from "../modules/manager/pages/ReviewManagementPage";
import SettlementApprovalPage from "../modules/manager/pages/SettlementApprovalPage";
import RiskListPage from "../modules/manager/pages/RiskListPage";
import StatisticsReportsPage from "../modules/manager/pages/StatisticsReportsPage";
import ManagerPasswordPage from "../modules/manager/pages/ManagerPasswordPage";
import ChangePasswordPage from "../pages/auth/ChangePasswordPage";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import UnauthorizedPage from "../pages/system/UnauthorizedPage";
import AppointmentsPage from "../modules/citizen/uc06_cancel_reschedule_appointment/pages/AppointmentsPage";
import CitizenHealthRecordPage from "../modules/citizen/uc07_view_electronic_health_record/pages/CitizenHealthRecordPage";
import CitizenSharePage from "../modules/citizen/uc08_share_health_record_qr_otp/pages/CitizenSharePage";
import CitizenBookingPage from "../modules/citizen/uc05_book_appointment/pages/CitizenBookingPage";
import type { Role } from "../types/auth";
import { isTokenExpiredOrMalformed, isValidRole } from "../utils/authStorage";
import RoleRoute from "./RoleRoute";
import ManagerLayout from "../components/layout/ManagerLayout";
import DoctorAccountsPage from '../modules/manager/pages/DoctorAccountsPage';
import IndicationCatalogPage from "../modules/manager/pages/IndicationCatalogPage";
import ScreeningPackagesPage from "../modules/manager/pages/ScreeningPackagesPage";
import ScreeningTargetsPage from "../modules/manager/pages/ExamQuotasPage";
import ScheduleCoordinationPage from "../modules/manager/pages/ScheduleCoordinationPage";
import ExamShiftsPage from "../modules/manager/pages/ExamShiftsPage";

const DEFAULT_ROUTES: Record<Role, string> = {
  NGUOI_DAN: "/citizen/dashboard",
  BAC_SI: "/doctor/reception",
  QUAN_LY: "/manager/dashboard",
};

function HomeRedirect() {
  const { token, isAuthenticated, user, clearSession } = useAuth();
  const invalidSession =
    !isAuthenticated ||
    !token ||
    !user ||
    isTokenExpiredOrMalformed(token) ||
    !isValidRole(user.role);

  useEffect(() => {
    if (invalidSession && (token || user)) {
      clearSession();
    }
  }, [invalidSession, token, user, clearSession]);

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
        <Route element={<DoctorLayout />}>
          <Route path="/doctor/reception" element={<DoctorReceptionPage />} />
        </Route>
      </Route>

      {/* MANAGER AREA (A3) */}
      <Route element={<RoleRoute allowedRoles={["QUAN_LY"]} />}>
        <Route element={<ManagerLayout />}>
          <Route path="/manager/dashboard" element={<ManagerDashboardPage />} />
          <Route path="/manager/doctor-accounts" element={<DoctorAccountsPage />} />
          <Route path="/manager/indications" element={<IndicationCatalogPage />} />
          <Route path="/manager/screening-packages" element={<ScreeningPackagesPage />} />
          <Route path="/manager/screening-targets" element={<ScreeningTargetsPage />} />
          <Route path="/manager/exam-shifts" element={<ExamShiftsPage />} />
          <Route path="/manager/appointments" element={<ScheduleCoordinationPage />} />
          <Route path="/manager/medical-records" element={<ReviewManagementPage />} />
          <Route path="/manager/billing" element={<SettlementApprovalPage />} />
          <Route path="/manager/risk-list" element={<RiskListPage />} />
          <Route path="/manager/reports" element={<StatisticsReportsPage />} />
          <Route path="/manager/change-password" element={<ManagerPasswordPage />} />
        </Route>
      </Route>

      {/* SYSTEM */}
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
