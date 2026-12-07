import { NavLink, Outlet } from 'react-router-dom';
import '../../modules/manager/pages/manager.css';

/** SỬA đường dẫn cho khớp với file routes của bạn. */
export const MANAGER_MENU = [
  { to: '/manager/doctor-accounts', label: 'Tài khoản bác sĩ' },
  { to: '/manager/screening-packages', label: 'Gói khám sàng lọc' },
  { to: '/manager/screening-targets', label: 'Chỉ tiêu khám' },
  { to: '/manager/appointments', label: 'Điều phối lịch khám' },
  { to: '/manager/medical-records', label: 'Giám định hồ sơ' },
  { to: '/manager/billing', label: 'Phê duyệt quyết toán' },
  { to: '/manager/risk-list', label: 'Danh sách nguy cơ' },
  { to: '/manager/reports', label: 'Báo cáo thống kê' },
  { to: '/manager/change-password', label: 'Đổi mật khẩu' },
];

interface Props {
  /** Họ tên người đăng nhập (lấy từ context/store đăng nhập của bạn). */
  userName?: string;
}

/** Khung chung cho các màn hình quản lý: thanh bên + thanh trên. Dùng làm layout route (có <Outlet />). */
export default function ManagerLayout({ userName = 'Quản lý' }: Props) {
  return (
    <div className="mg-shell">
      <aside className="mg-sidebar">
        <div className="mg-brand">
          <div className="mg-brand-title">Sổ sức khỏe điện tử</div>
          <div className="mg-brand-sub">Cổng quản lý</div>
        </div>
        <nav className="mg-nav">
          {MANAGER_MENU.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `mg-nav-item${isActive ? ' mg-nav-item-active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="mg-main">
        <header className="mg-topbar">
          <span className="mg-user">{userName}</span>
          <span className="mg-logo">Logo</span>
        </header>
        <main className="mg-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
