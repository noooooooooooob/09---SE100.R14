import { useAuth } from "../../../hooks/useAuth";

export default function ManagerDashboardPage() {
  const { user } = useAuth();

  return (
    <section className="role-hero-card">
      <h1>Khu vực Quản lý Trạm y tế &amp; Giám định</h1>
      <p>
        Xin chào {user?.fullName}. Quản lý tài khoản bác sĩ, gói khám, chỉ tiêu,
        giám định hồ sơ và quyết toán kinh phí.
      </p>

      <div className="role-meta-grid">
        <div className="role-meta-item">
          <span className="role-meta-label">Tài khoản đăng nhập</span>
          <span className="role-meta-value">{user?.identifier}</span>
        </div>
        <div className="role-meta-item">
          <span className="role-meta-label">Vai trò</span>
          <span className="role-meta-value">{user?.role}</span>
        </div>
      </div>
    </section>
  );
}
