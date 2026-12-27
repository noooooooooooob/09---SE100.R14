import { HeartPulse, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./PortalLayout.css";

type ProfileAction = { to: string; label?: string } | { onClick: () => void; active: boolean };

const PORTAL_AREAS = {
  citizen: { role: "Người dân", initials: "ND", shell: "citizen-shell" },
  doctor: { role: "Bác sĩ", initials: "BS", shell: "doctor-app-shell" },
  manager: { role: "Quản lý", initials: "QL", shell: "manager-app-shell" },
};

interface PortalLayoutProps {
  area: keyof typeof PORTAL_AREAS;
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
  const { user, logout, loggingOut, logoutError } = useAuth();
  const { role, initials: fallbackInitials, shell } = PORTAL_AREAS[area];
  const initials = user?.fullName?.trim().split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0]).join("").toLocaleUpperCase("vi-VN")
    || fallbackInitials;
  const mainId = `${area}-main`;
  const profileContent = (
    <>
      <span className="portal-avatar" aria-hidden="true">{initials}</span>
      <span className="portal-account-name">{user?.fullName}<small>{role}</small></span>
    </>
  );

  return (
    <div className={`portal-theme portal-shell ${shell}`}>
      <a className="portal-skip" href={`#${mainId}`}>Đến nội dung chính</a>
      <header className="portal-header">
        <Link to={home} onClick={onHomeClick} className="portal-brand">
          <HeartPulse size={24} aria-hidden="true" /><span>SỔ SỨC KHỎE</span>
        </Link>
        <div className="portal-account">
          {"to" in profile ? (
            <Link to={profile.to} className="portal-account-profile" aria-label={profile.label ?? "Mở hồ sơ cá nhân"}>{profileContent}</Link>
          ) : (
            <button type="button" className="portal-account-profile" onClick={profile.onClick}
              aria-label="Mở tài khoản cá nhân" aria-current={profile.active ? "page" : undefined}>
              {profileContent}
            </button>
          )}
          <button type="button" className="portal-icon-button" onClick={() => void logout()}
            aria-label="Đăng xuất" title="Đăng xuất" disabled={loggingOut}>
            <LogOut size={19} aria-hidden="true" />
          </button>
        </div>
      </header>
      <aside className="portal-sidebar">
        <nav aria-label={`Điều hướng ${role.toLocaleLowerCase("vi-VN")}`}>{navigation}</nav>
        {sidebarExtras}
      </aside>
      <main id={mainId} className="portal-main" tabIndex={-1}>
        {logoutError && <p className="portal-logout-error" role="alert">{logoutError}</p>}
        {children}
      </main>
    </div>
  );
}
