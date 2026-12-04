import { useAuth } from "../../../hooks/useAuth";

export default function DoctorReceptionPage() {
  const { user } = useAuth();

  return (
    <section className="role-hero-card">
      <h1>Khu vực tác nghiệp Bác sĩ / Cán bộ y tế</h1>
      <p>
        Xin chào {user?.fullName}. Tiếp nhận người dân (QR/CCCD), nhập sinh hiệu,
        phân loại nguy cơ và kê đơn BHYT.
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
