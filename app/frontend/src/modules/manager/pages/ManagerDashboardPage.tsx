import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import { MANAGER_MENU } from "../navigation";

export default function ManagerDashboardPage() {
  const { user } = useAuth();

  return (
    <section className="manager-page">
      <header className="manager-page-heading">
        <div>
          <h1>Tổng quan quản lý</h1>
          {user?.fullName && <p>Xin chào {user.fullName}.</p>}
        </div>
      </header>

      <div className="manager-dashboard-grid">
        {MANAGER_MENU.map(({ to, label, icon: Icon, description }) => (
          <Link to={to} key={to}>
            <Icon size={22} aria-hidden="true" />
            <strong>{label}</strong>
            <span>{description}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
