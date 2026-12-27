import { Home } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { MANAGER_MENU } from "../../modules/manager/navigation";
import PortalLayout from "./PortalLayout";
import "../../modules/manager/manager.css";

export default function ManagerLayout() {
  return (
    <PortalLayout
      area="manager"
      home="/manager/dashboard"
      profile={{ to: "/manager/account", label: "Mở tài khoản cá nhân" }}
      navigation={
        <>
          <NavLink to="/manager/dashboard"><Home size={18} aria-hidden="true" />Tổng quan</NavLink>
          {MANAGER_MENU.map(({ to, label, icon: Icon }) => (
            <NavLink to={to} key={to}><Icon size={18} aria-hidden="true" />{label}</NavLink>
          ))}
        </>
      }
    >
      <Outlet />
    </PortalLayout>
  );
}
