import { HeartPulse, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./PortalLayout.css";

type ProfileAction = { to: string } | { onClick: () => void; active: boolean };

interface PortalLayoutProps {
  area: "citizen" | "doctor";
  home: string;
  onHomeClick?: () => void;
  profile: ProfileAction;
  navigation: ReactNode;
  sidebarExtras?: ReactNode;
  children: ReactNode;
}

export default function PortalLayout({
  area, home, onHomeClick, profile, navigation, sidebarExtras, children,
}: PortalLayoutProps) {
  const { user, logout } = useAuth();
  const role = area === "citizen" ? "Người dân" : "Bác sĩ";
  const initials = user?.fullName?.trim().split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0]).join("").toLocaleUpperCase("vi-VN")
    || (area === "citizen" ? "ND" : "BS");
  const mainId = `${area}-main`;
  const profileContent = (
    <>
      <span className="portal-avatar" aria-hidden="true">{initials}</span>
      <span className="portal-account-name">{user?.fullName}<small>{role}</small></span>
    </>
  );

  return (
    <div className={`portal-shell ${area === "citizen" ? "citizen-shell" : "doctor-app-shell"}`}>
      <a className="portal-skip" href={`#${mainId}`}>Đến nội dung chính</a>
      <header className="portal-header">
        <Link to={home} onClick={onHomeClick} className="portal-brand">
          <HeartPulse size={24} aria-hidden="true" /><span>SỔ SỨC KHỎE</span>
        </Link>
        <div className="portal-account">
          {"to" in profile ? (
            <Link to={profile.to} className="portal-account-profile" aria-label="Mở hồ sơ cá nhân">{profileContent}</Link>
          ) : (
            <button type="button" className="portal-account-profile" onClick={profile.onClick}
              aria-label="Mở tài khoản cá nhân" aria-current={profile.active ? "page" : undefined}>
              {profileContent}
            </button>
          )}
          <button type="button" className="portal-icon-button" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất">
            <LogOut size={19} aria-hidden="true" />
          </button>
        </div>
      </header>
      <aside className="portal-sidebar">
        <nav aria-label={`Điều hướng ${role.toLocaleLowerCase("vi-VN")}`}>{navigation}</nav>
        {sidebarExtras}
      </aside>
      <main id={mainId} className="portal-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
