import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  HeartPulse,
  Home,
  KeyRound,
  LogOut,
  PackageSearch,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "../../modules/manager/pages/manager.css";
import "../../modules/manager/manager.css";

const MANAGER_MENU = [
  { to: "/manager/doctor-accounts", label: "Tài khoản bác sĩ", icon: Users },
  { to: "/manager/screening-packages", label: "Gói khám sàng lọc", icon: PackageSearch },
  { to: "/manager/screening-targets", label: "Chỉ tiêu khám", icon: ClipboardList },
  { to: "/manager/appointments", label: "Điều phối lịch khám", icon: CalendarDays },
  { to: "/manager/medical-records", label: "Giám định hồ sơ", icon: ClipboardCheck },
  { to: "/manager/billing", label: "Phê duyệt quyết toán", icon: ShieldCheck },
  { to: "/manager/risk-list", label: "Danh sách nguy cơ", icon: Activity },
  { to: "/manager/reports", label: "Báo cáo thống kê", icon: BarChart3 },
];

export default function ManagerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = user?.fullName
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("") || "QL";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="mg-shell">
      <header className="mg-header">
        <Link to="/manager/doctor-accounts" className="mg-brand">
          <span className="mg-brand-mark"><HeartPulse size={22} /></span>
          <span className="mg-brand-copy"><strong>SỔ SỨC KHỎE</strong><small>CỔNG QUẢN LÝ TRẠM Y TẾ</small></span>
        </Link>
        <div className="mg-account">
          <span className="mg-avatar" aria-hidden="true">{initials}</span>
          <span className="mg-account-name">{user?.fullName || "Quản lý"}<small>Quản lý / Giám định</small></span>
          <Link to="/manager/change-password" className="mg-header-button"><KeyRound size={16} /> Đổi mật khẩu</Link>
          <button type="button" onClick={handleLogout} className="mg-header-button mg-logout"><LogOut size={16} /> Đăng xuất</button>
        </div>
      </header>

      <aside className="mg-sidebar" aria-label="Điều hướng khu vực quản lý">
        <span className="mg-section-label">KHU VỰC QUẢN LÝ</span>
        <nav className="mg-nav">
          <NavLink to="/manager/dashboard" className={({ isActive }) => `mg-nav-item${isActive ? " mg-nav-item-active" : ""}`}>
            <Home size={18} /> Tổng quan
          </NavLink>
          {MANAGER_MENU.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `mg-nav-item${isActive ? " mg-nav-item-active" : ""}`}
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
          <NavLink to="/manager/change-password" className={({ isActive }) => `mg-nav-item${isActive ? " mg-nav-item-active" : ""}`}>
            <KeyRound size={18} /> Đổi mật khẩu
          </NavLink>
        </nav>
        <div className="mg-sidebar-footer"><span>Đăng nhập với</span><strong>{user?.identifier || "Tài khoản quản lý"}</strong></div>
      </aside>

      <main className="mg-content"><Outlet /></main>
    </div>
  );
}
