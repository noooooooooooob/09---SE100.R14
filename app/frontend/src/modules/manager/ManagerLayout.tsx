import {
  Activity, BarChart3, ClipboardCheck, ClipboardList, KeyRound, LogOut,
  PackageSearch, ShieldCheck, Stethoscope, Users, HeartPulse,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./manager.css";

const navigation = [
  { label: "Tài khoản bác sĩ", icon: Users, disabled: true },
  { label: "Gói khám", icon: PackageSearch, disabled: true },
  { label: "Chỉ tiêu khám", icon: ClipboardList, disabled: true },
  { label: "Điều phối lịch", icon: Stethoscope, disabled: true },
  { label: "Giám định hồ sơ", icon: ClipboardCheck, to: "/manager/review" },
  { label: "Phê duyệt quyết toán", icon: ShieldCheck, to: "/manager/settlements" },
  { label: "Danh sách nguy cơ", icon: Activity, to: "/manager/risks" },
  { label: "Báo cáo thống kê", icon: BarChart3, to: "/manager/reports" },
  { label: "Đổi mật khẩu", icon: KeyRound, to: "/manager/password" },
];

export default function ManagerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = user?.fullName?.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join("") || "QL";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="manager-shell">
      <header className="manager-header">
        <Link to="/manager/dashboard" className="manager-brand">
          <span className="manager-brand-mark"><HeartPulse size={21} /></span>
          <span>SỔ SỨC KHỎE <small>QUẢN LÝ TRẠM Y TẾ</small></span>
        </Link>
        <div className="manager-account">
          <span className="manager-avatar">{initials}</span>
          <span className="manager-account-name">{user?.fullName}<small>Quản lý / Giám định</small></span>
          <Link to="/manager/password" className="manager-header-action"><KeyRound size={16} /> Đổi mật khẩu</Link>
          <button type="button" className="manager-header-action manager-logout" onClick={handleLogout}><LogOut size={16} /> Đăng xuất</button>
        </div>
      </header>

      <aside className="manager-sidebar" aria-label="Điều hướng quản lý">
        <div className="manager-sidebar-title">KHU VỰC QUẢN LÝ</div>
        <nav>
          <NavLink to="/manager/dashboard" end className={({ isActive }) => `manager-nav-link${isActive ? " active" : ""}`}>
            <Activity size={18} /> Tổng quan
          </NavLink>
          {navigation.map(({ label, icon: Icon, to, disabled }) => disabled ? (
            <span key={label} className="manager-nav-link manager-nav-disabled" aria-disabled="true" title="Màn hình này thuộc phạm vi thành viên khác">
              <Icon size={18} /> {label}
            </span>
          ) : (
            <NavLink key={label} to={to!} className={({ isActive }) => `manager-nav-link${isActive ? " active" : ""}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="manager-sidebar-footer">
          <span>Quyền truy cập</span><strong>Quản lý / Giám định</strong>
        </div>
      </aside>

      <main className="manager-main"><Outlet /></main>
    </div>
  );
}
