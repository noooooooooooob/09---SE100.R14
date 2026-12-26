import { CalendarDays, ClipboardList, MapPin, QrCode, Send, Stethoscope, type LucideIcon } from "lucide-react";
import { Outlet } from "react-router-dom";
import { useLayoutEffect, useState } from "react";
import PortalLayout from "../../components/layout/PortalLayout";
import type { DoctorLayoutContext, DoctorSection, ReceptionMethod } from "./types/doctor";
import "./DoctorLayout.css";

const NAV_ITEMS: Array<{ id: DoctorSection; label: string; icon: LucideIcon }> = [
  { id: "today", label: "Lịch khám hôm nay", icon: CalendarDays },
  { id: "reception", label: "Tiếp nhận", icon: Stethoscope },
  { id: "shared-record", label: "Tra cứu Sổ sức khỏe", icon: QrCode },
  { id: "records", label: "Phiếu khám đã lập", icon: ClipboardList },
  { id: "referrals", label: "Hồ sơ chuyển tuyến", icon: Send },
];

export default function DoctorLayout() {
  const [section, setSection] = useState<DoctorSection>("today");
  const [activeAppointment, setActiveAppointment] = useState<DoctorLayoutContext["activeAppointment"]>(null);
  const [intakeSessionKey, setIntakeSessionKey] = useState(0);
  const [lookupMode, setLookupMode] = useState<ReceptionMethod>("QR");
  const [stationName, setStationName] = useState("");

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [section, intakeSessionKey]);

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
    <PortalLayout area="doctor" home="/doctor/reception" onHomeClick={() => handleSectionChange("today")}
      profile={{ onClick: () => handleSectionChange("account"), active: section === "account" }}
      navigation={NAV_ITEMS.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" aria-current={section === id ? "page" : undefined}
          onClick={() => handleSectionChange(id)}>
          <Icon size={18} aria-hidden="true" />
          {label}
        </button>
      ))}
      sidebarExtras={stationName && <div className="doctor-sidebar-station">
        <MapPin size={16} aria-hidden="true" /><span>{stationName}</span>
      </div>}
    >
      <Outlet context={outletContext} />
    </PortalLayout>
  );
}
