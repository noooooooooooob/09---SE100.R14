import { Activity, BarChart3, CalendarDays, CalendarPlus, ClipboardCheck, ClipboardList, PackageSearch, ShieldCheck, Users } from "lucide-react";

export const MANAGER_MENU = [
  { to: "/manager/doctor-accounts", label: "Tài khoản bác sĩ", icon: Users, description: "Tạo tài khoản, khóa hoặc mở khóa" },
  { to: "/manager/indications", label: "Quản lý chỉ định", icon: ClipboardList, description: "Quản lý danh mục dịch vụ dùng chung" },
  { to: "/manager/screening-packages", label: "Gói khám sàng lọc", icon: PackageSearch, description: "Tạo, sửa và quản lý gói đang áp dụng" },
  { to: "/manager/screening-targets", label: "Chỉ tiêu khám", icon: ClipboardList, description: "Phân bổ chỉ tiêu theo trạm và kỳ" },
  { to: "/manager/exam-shifts", label: "Quản lý ca khám", icon: CalendarPlus, description: "Tạo ca và phân công bác sĩ theo trạm" },
  { to: "/manager/appointments", label: "Điều phối lịch khám", icon: CalendarDays, description: "Xem ca khám, chuyển lịch và chỉnh định mức" },
  { to: "/manager/medical-records", label: "Giám định hồ sơ", icon: ClipboardCheck, description: "Rà soát phiếu khám và hoàn tất đợt giám định" },
  { to: "/manager/billing", label: "Phê duyệt quyết toán", icon: ShieldCheck, description: "Xem kinh phí và ra quyết định theo đợt" },
  { to: "/manager/risk-list", label: "Danh sách nguy cơ", icon: Activity, description: "Theo dõi người dân có nguy cơ mức 3 hoặc 4" },
  { to: "/manager/reports", label: "Báo cáo thống kê", icon: BarChart3, description: "Tổng hợp và xem chi tiết số liệu" },
];
