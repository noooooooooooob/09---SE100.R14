import { BarChart3, ClipboardCheck, ShieldCheck, Activity, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";

export default function ManagerDashboardPage() {
  const { user } = useAuth();

  return (
    <section className="role-hero-card">
      <h1>Khu vực Quản lý Trạm y tế &amp; Giám định</h1>
      <p>Xin chào {user?.fullName}. Từ đây bạn có thể mở các chức năng giám định, quyết toán, theo dõi nguy cơ và báo cáo thống kê.</p>
      <div className="manager-dashboard-grid">
        <Link to="/manager/review"><ClipboardCheck size={22} /><strong>Giám định hồ sơ</strong><span>Kiểm tra kết quả và lý do xuất toán</span><ArrowRight size={17} /></Link>
        <Link to="/manager/settlements"><ShieldCheck size={22} /><strong>Phê duyệt quyết toán</strong><span>Xem phần BHYT và ngân sách</span><ArrowRight size={17} /></Link>
        <Link to="/manager/risks"><Activity size={22} /><strong>Danh sách nguy cơ</strong><span>Lọc hồ sơ mức 3 và 4</span><ArrowRight size={17} /></Link>
        <Link to="/manager/reports"><BarChart3 size={22} /><strong>Báo cáo thống kê</strong><span>Tổng hợp các chỉ số hệ thống</span><ArrowRight size={17} /></Link>
      </div>
    </section>
  );
}
