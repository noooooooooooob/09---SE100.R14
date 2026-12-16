import { CalendarDays, ClipboardList, Heart, HelpCircle, Home, KeyRound, Share2 } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import PortalLayout from "../../components/layout/PortalLayout";
import "./CitizenLayout.css";

export default function CitizenLayout() {
  return (
    <PortalLayout area="citizen" home="/citizen/dashboard" profile={{ to: "/citizen/profile" }}
      navigation={
        <>
          <NavLink to="/citizen/dashboard"><Home size={18} aria-hidden="true" />Tổng quan</NavLink>
          <NavLink to="/citizen/packages"><ClipboardList size={18} aria-hidden="true" />Gói khám</NavLink>
          <NavLink to="/citizen/book-appointment"><CalendarDays size={18} aria-hidden="true" />Đặt lịch khám</NavLink>
          <NavLink to="/citizen/appointments"><CalendarDays size={18} aria-hidden="true" />Lịch hẹn của tôi</NavLink>
          <NavLink to="/citizen/health-record"><Heart size={18} aria-hidden="true" />Sổ sức khỏe</NavLink>
          <NavLink to="/citizen/share"><Share2 size={18} aria-hidden="true" />Chia sẻ hồ sơ</NavLink>
        </>
      }
      sidebarExtras={
        <>
          <div className="portal-support"><span>Hỗ trợ</span>
            <details><summary><HelpCircle size={18} aria-hidden="true" />Trung tâm trợ giúp</summary><p>Liên hệ trạm y tế để được hỗ trợ thông tin hồ sơ và quyền lợi khám sàng lọc.</p></details>
            <Link to="/change-password"><KeyRound size={18} aria-hidden="true" />Đổi mật khẩu</Link>
          </div>
          <small className="portal-sidebar-footer">Chủ động chăm sóc sức khỏe</small>
        </>
      }
    >
      <Outlet />
    </PortalLayout>
  );
}
