import {
  CalendarDays,
  ClipboardList,
  FileHeart,
  HeartPulse,
  LogOut,
  MapPin,
  Send,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import type { DoctorLayoutContext, DoctorSection, ReceptionMethod } from "./types/doctor";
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

function getTodayLabel() {
  const value = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
  return value.charAt(0).toLocaleUpperCase("vi-VN") + value.slice(1);
}

export default function DoctorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState<DoctorSection>("today");
  const [activeAppointment, setActiveAppointment] = useState<DoctorLayoutContext["activeAppointment"]>(null);
  const [intakeSessionKey, setIntakeSessionKey] = useState(0);
  const [lookupMode, setLookupMode] = useState<ReceptionMethod>("QR");
  const [stationName, setStationName] = useState("");
  const initials = user?.fullName?.split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0]).join("") || "BS";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleSectionChange = (nextSection: DoctorSection) => {
    setActiveAppointment(null);
    if (nextSection === "reception") {
      setLookupMode("QR");
      setIntakeSessionKey((key) => key + 1);
    }
    setSection(nextSection);
  };

  const outletContext: DoctorLayoutContext = {
    section,
    setSection,
    activeAppointment,
    setActiveAppointment,
    intakeSessionKey,
    lookupMode,
    setLookupMode,
    stationName,
    setStationName,
  };

  return (
    <div className="doctor-app-shell">
      <aside className="doctor-sidebar">
        <Link to="/doctor/reception" className="doctor-brand" onClick={() => handleSectionChange("today")}>
          <span className="doctor-brand-mark" aria-hidden="true"><HeartPulse size={21} /></span>
          <span className="doctor-brand-copy"><strong>Sổ Sức Khỏe</strong><small>Điện Tử</small></span>
        </Link>

        {stationName && <div className="doctor-sidebar-location">
          <MapPin size={15} aria-hidden="true" />
          <span>{stationName}</span>
        </div>}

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
        </div>
      </aside>

      <div className="doctor-main-shell">
        <header className="doctor-topbar">
          <div className="doctor-topbar-heading">
            <p><CalendarDays size={14} aria-hidden="true" /> {getTodayLabel()}</p>
          </div>
          <div className="doctor-topbar-account">
            <button
              type="button"
              className="doctor-topbar-profile"
              onClick={() => handleSectionChange("account")}
              aria-label="Mở tài khoản cá nhân"
              aria-current={section === "account" ? "page" : undefined}
            >
              <span className="doctor-topbar-avatar" aria-hidden="true">{initials}</span>
              <span className="doctor-topbar-profile-copy">
                <strong>{user?.fullName || "Bác sĩ"}</strong>
                <small>Bác sĩ</small>
              </span>
            </button>
            <button type="button" className="doctor-topbar-logout" onClick={handleLogout} aria-label="Đăng xuất" title="Đăng xuất">
              <LogOut size={19} aria-hidden="true" />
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
