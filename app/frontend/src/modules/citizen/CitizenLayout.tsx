import { CalendarDays, ClipboardList, Heart, HeartPulse, HelpCircle, Home, KeyRound, LogOut, Share2 } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./CitizenLayout.css";

export default function CitizenLayout() {
  const { user, logout } = useAuth();
  const initials = user?.fullName?.split(/\s+/).filter(Boolean).slice(-2).map(word => word[0]).join("") || "ND";
  return <div className="citizen-shell">
    <a className="citizen-skip" href="#citizen-main">Đến nội dung chính</a>
    <header className="citizen-header">
      <Link to="/citizen/dashboard" className="citizen-brand"><HeartPulse size={24} aria-hidden="true" /><span>SỔ SỨC KHỎE</span></Link>
      <div className="citizen-account">
        <Link to="/citizen/profile" className="citizen-account-profile" aria-label="Mở hồ sơ cá nhân">
          <span className="citizen-avatar" aria-hidden="true">{initials}</span>
          <span className="citizen-account-name">{user?.fullName}<small>Người dân</small></span>
        </Link>
        <button onClick={logout} type="button" className="citizen-icon-button" aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={19} /></button>
      </div>
    </header>
    <aside className="citizen-sidebar" aria-label="Điều hướng người dân">
      <nav>
        <NavLink to="/citizen/dashboard"><Home size={18} />Tổng quan</NavLink>
        <NavLink to="/citizen/packages"><ClipboardList size={18} />Gói khám</NavLink>
        <NavLink to="/citizen/book-appointment"><CalendarDays size={18} />Đặt lịch khám</NavLink>
        <NavLink to="/citizen/appointments"><CalendarDays size={18} />Lịch hẹn của tôi</NavLink>
        <NavLink to="/citizen/health-record"><Heart size={18} />Sổ sức khỏe</NavLink>
        <NavLink to="/citizen/share"><Share2 size={18} />Chia sẻ hồ sơ</NavLink>
      </nav>
      <div className="citizen-support"><span>Hỗ trợ</span>
        <details><summary><HelpCircle size={18} />Trung tâm trợ giúp</summary><p>Liên hệ trạm y tế để được hỗ trợ thông tin hồ sơ và quyền lợi khám sàng lọc.</p></details>
        <Link to="/change-password"><KeyRound size={18} />Đổi mật khẩu</Link>
      </div>
      <small className="citizen-sidebar-footer">Chủ động chăm sóc sức khỏe</small>
    </aside>
    <main id="citizen-main" className="citizen-main" tabIndex={-1}><Outlet /></main>
  </div>;
}
