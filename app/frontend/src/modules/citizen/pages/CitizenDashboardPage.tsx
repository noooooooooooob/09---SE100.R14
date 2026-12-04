import { useAuth } from "../../../hooks/useAuth";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "../../../components/layout/RoleLayout.css";

export default function CitizenDashboardPage() {
  const { user } = useAuth();

  return (
    <section className="role-hero-card">
      <h1>Xin chào, {user?.fullName}</h1>
      <p>
        Cổng thông tin Người dân — Quản lý lịch khám sàng lọc và Sổ sức khỏe
        điện tử.
      </p>

      <div className="role-meta-grid">
        <div className="role-meta-item">
          <span className="role-meta-label">Số CCCD</span>
          <span className="role-meta-value">{user?.cccd || user?.identifier}</span>
        </div>
        <div className="role-meta-item">
          <span className="role-meta-label">Mã Sổ sức khỏe</span>
          <span className="role-meta-value">
            {user?.healthRecordCode || "Chưa khởi tạo"}
          </span>
        </div>
        <div className="role-meta-item">
          <span className="role-meta-label">Số điện thoại</span>
          <span className="role-meta-value">
            {user?.phoneNumber || "Chưa cập nhật"}
          </span>
        </div>
      </div>
      <Link to="/citizen/packages" className="citizen-dashboard-link">Xem gói khám phù hợp <ArrowRight size={18} /></Link>
    </section>
  );
}
