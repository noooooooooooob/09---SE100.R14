import {
  CalendarDays,
  ClipboardList,
  FileHeart,
  HeartPulse,
  KeyRound,
  LogOut,
  MapPin,
  Send,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { DOCTOR_WORKPLACE } from "./data/doctorMockData";
import type { DoctorLayoutContext, DoctorSection } from "./types/doctor";
import "./DoctorLayout.css";

const NAV_ITEMS: Array<{
  id: DoctorSection;
  label: string;
  icon: LucideIcon;
}> = [
  { id: "today", label: "Lịch khám hôm nay", icon: CalendarDays },
  { id: "reception", label: "Tiếp nhận", icon: Stethoscope },
  { id: "records", label: "Phiếu khám đã lập", icon: ClipboardList },
  { id: "referrals", label: "Hồ sơ chuyển tuyến", icon: Send },
];

const SECTION_LABELS: Record<DoctorSection, string> = {
  today: "Lịch khám hôm nay",
  reception: "Tiếp nhận người dân",
  records: "Phiếu khám đã lập",
  referrals: "Hồ sơ chuyển tuyến",
};

function getTodayLabel() {
  const value = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());
  return value.charAt(0).toLocaleUpperCase("vi-VN") + value.slice(1);
}

export default function DoctorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState<DoctorSection>("today");
  const [activeAppointment, setActiveAppointment] = useState<DoctorLayoutContext["activeAppointment"]>(null);
  const [intakeSessionKey, setIntakeSessionKey] = useState(0);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleSectionChange = (nextSection: DoctorSection) => {
    setActiveAppointment(null);
    if (nextSection === "reception") setIntakeSessionKey((key) => key + 1);
    setSection(nextSection);
  };

  const outletContext: DoctorLayoutContext = {
    section,
    setSection,
    activeAppointment,
    setActiveAppointment,
    intakeSessionKey,
  };

  return (
    <div className="doctor-app-shell">
      <aside className="doctor-sidebar">
        <Link to="/doctor/reception" className="doctor-brand" onClick={() => handleSectionChange("today")}>
          <span className="doctor-brand-mark" aria-hidden="true"><HeartPulse size={21} /></span>
          <span className="doctor-brand-copy">
            <strong>Sổ Sức Khỏe</strong>
            <small>Điện Tử</small>
          </span>
        </Link>

        <div className="doctor-sidebar-location">
          <MapPin size={15} aria-hidden="true" />
          <span>{DOCTOR_WORKPLACE.station}</span>
        </div>

        <nav className="doctor-nav" aria-label="Điều hướng khu vực bác sĩ">
          <span className="doctor-nav-caption">TÁC NGHIỆP</span>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              className={`doctor-nav-item${section === id ? " is-active" : ""}`}
              key={id}
              type="button"
              aria-current={section === id ? "page" : undefined}
              onClick={() => handleSectionChange(id)}
            >
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="doctor-sidebar-bottom">
          <div className="doctor-sidebar-tip">
            <span className="doctor-tip-icon"><FileHeart size={17} /></span>
            <p>Thông tin sức khỏe luôn được bảo mật trong quá trình khám.</p>
          </div>
          <div className="doctor-profile-card">
            <span className="doctor-avatar" aria-hidden="true"><Stethoscope size={17} /></span>
            <span className="doctor-profile-copy">
              <strong>{user?.fullName || "Bác sĩ"}</strong>
              <small>{user?.identifier} · Bác sĩ / Cán bộ y tế</small>
            </span>
            <span className="doctor-online-dot" title="Đang hoạt động" />
          </div>
        </div>
      </aside>

      <div className="doctor-main-shell">
        <header className="doctor-topbar">
          <div className="doctor-topbar-heading">
            <span className="doctor-topbar-overline">KHU VỰC BÁC SĨ</span>
            <h1>{SECTION_LABELS[section]}</h1>
            <p><CalendarDays size={14} aria-hidden="true" /> {getTodayLabel()}</p>
          </div>
          <div className="doctor-topbar-actions">
            <span className="doctor-topbar-user">{user?.fullName}</span>
            <Link to="/change-password" className="doctor-topbar-action">
              <KeyRound size={16} aria-hidden="true" />
              <span>Đổi mật khẩu</span>
            </Link>
            <button type="button" className="doctor-topbar-logout" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="doctor-content">
          <Outlet context={outletContext} />
        </main>
      </div>
    </div>
  );
}
