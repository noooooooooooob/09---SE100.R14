import { Home, KeyRound } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { MANAGER_MENU } from "../../modules/manager/navigation";
import PortalLayout from "./PortalLayout";
import "../../modules/manager/manager.css";

export default function ManagerLayout() {
  return (
    <PortalLayout
      area="manager"
      home="/manager/dashboard"
      profile={{ to: "/manager/change-password", label: "Đổi mật khẩu" }}
      navigation={
        <>
          <NavLink to="/manager/dashboard"><Home size={18} aria-hidden="true" />Tổng quan</NavLink>
          {MANAGER_MENU.map(({ to, label, icon: Icon }) => (
            <NavLink to={to} key={to}><Icon size={18} aria-hidden="true" />{label}</NavLink>
          ))}
          <NavLink to="/manager/change-password"><KeyRound size={18} aria-hidden="true" />Đổi mật khẩu</NavLink>
        </>
      }
    >
      <Outlet />
    </PortalLayout>
  );
}
