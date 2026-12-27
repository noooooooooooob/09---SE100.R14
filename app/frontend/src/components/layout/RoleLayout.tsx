import { HeartPulse, KeyRound, LogOut } from "lucide-react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import type { Role } from "../../types/auth";
import "./RoleLayout.css";

const ROLE_LABELS: Record<Role, string> = {
  NGUOI_DAN: "Người dân",
  BAC_SI: "Bác sĩ / CBYT",
  QUAN_LY: "Quản lý / Giám định",
};

export default function RoleLayout({ panelTitle }: { panelTitle: string }) {
  const { user, logout, loggingOut, logoutError } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (await logout()) navigate("/login", { replace: true });
  };

  return (
    <div className="role-shell">
      <header className="role-header">
        <Link to="/" className="role-brand">
          <span className="role-brand-icon" aria-hidden="true">
            <HeartPulse size={20} />
          </span>
          <span>Sổ Sức Khỏe Điện Tử</span>
          <span className="role-badge">{panelTitle}</span>
        </Link>

        <div className="role-actions">
          <span className="role-user-name">
            {user?.fullName} ({user ? ROLE_LABELS[user.role] : ""})
          </span>

          <Link to="/change-password" className="role-link-btn">
            <KeyRound size={15} />
            Đổi mật khẩu
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="role-logout-btn"
          >
            <LogOut size={15} />
            Đăng xuất
          </button>
        </div>
      </header>

      <main className="role-main">
        {logoutError && <p role="alert">{logoutError}</p>}
        <Outlet />
      </main>
    </div>
  );
}
