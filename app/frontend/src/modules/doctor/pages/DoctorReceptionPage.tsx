import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  Search,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../../hooks/useAuth";
import DoctorIntakeScreen from "../components/DoctorIntakeScreen";
import DoctorAccountPage from "./DoctorAccountPage";
import DoctorExamRecordsPage from "./DoctorExamRecordsPage";
import DoctorReferralsPage from "./DoctorReferralsPage";
import { DOCTOR_SHIFT_SUMMARY, DOCTOR_WORKPLACE } from "../data/doctorConfig";
import type {
  AppointmentStatus,
  DoctorAppointment,
  DoctorLayoutContext,
} from "../types/doctor";
import "./DoctorReceptionPage.css";

type StatusFilter = "ALL" | AppointmentStatus;

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  WAITING: "Chờ tiếp nhận",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Hoàn tất",
};

const FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: "ALL", label: "Tất cả" },
  { id: "WAITING", label: "Chờ tiếp nhận" },
  { id: "IN_PROGRESS", label: "Đang khám" },
  { id: "COMPLETED", label: "Hoàn tất" },
];

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tone: "teal" | "amber" | "blue" | "green";
}) {
  return (
    <article className={`doctor-stat-card stat-${tone}`}>
      <span className="doctor-stat-icon"><Icon size={18} strokeWidth={2} /></span>
      <div className="doctor-stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const Icon = status === "COMPLETED" ? CheckCircle2 : status === "IN_PROGRESS" ? Activity : Clock3;
  return (
    <span className={`doctor-status-badge status-${status.toLowerCase()}`}>
      <Icon size={14} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

function AppointmentList({
  appointments,
  allAppointments,
  onOpen,
}: {
  appointments: DoctorAppointment[];
  allAppointments: DoctorAppointment[];
  onOpen: (appointment: DoctorAppointment) => void;
}) {
  if (!appointments.length) {
    return <div className="doctor-list-empty"><CalendarDays size={22} /><strong>{allAppointments.length ? "Không tìm thấy lịch phù hợp" : "Chưa có lịch hẹn hôm nay"}</strong>{allAppointments.length > 0 && <span>Thử đổi trạng thái hoặc từ khóa tìm kiếm.</span>}</div>;
  }

  const groups: Array<{ slot: DoctorAppointment["slot"]; label: string; capacity: number }> = [
    { slot: "Sáng", label: "07:30 – 11:30", capacity: DOCTOR_SHIFT_SUMMARY.morningCapacity },
    { slot: "Chiều", label: "13:30 – 16:30", capacity: DOCTOR_SHIFT_SUMMARY.afternoonCapacity },
  ];

  return (
    <div className="doctor-appointment-groups">
      {groups.map((group) => {
        const groupItems = appointments.filter((appointment) => appointment.slot === group.slot);
        if (!groupItems.length) return null;
        const bookedCount = allAppointments.filter((appointment) => appointment.slot === group.slot).length;
        return (
          <section className="doctor-appointment-group" key={group.slot}>
            <div className="doctor-appointment-group-heading">
              <span className="doctor-time-icon"><Clock3 size={16} /></span>
              <strong>{group.label}</strong>
              <span className="doctor-slot-capacity">{bookedCount}/{group.capacity} lượt</span>
            </div>
            <div className="doctor-table-scroll">
              <table className="doctor-appointment-table">
                <thead>
                  <tr><th>Giờ</th><th>Người dân</th><th>Gói khám</th><th>Trạng thái</th><th><span className="doctor-visually-hidden">Thao tác</span></th></tr>
                </thead>
                <tbody>
                  {groupItems.map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="doctor-time-cell">{appointment.time}</td>
                      <td>
                        <div className="doctor-person-cell">
                          <strong>{appointment.fullName}</strong>
                          <span>{appointment.maskedPhone} <i>·</i> {appointment.age} tuổi · CCCD {appointment.maskedCccd}</span>
                        </div>
                      </td>
                      <td><span className="doctor-package-name">{appointment.packageName}</span></td>
                      <td><StatusBadge status={appointment.status} /></td>
                      <td className="doctor-action-cell">
                        <button type="button" className={`doctor-row-action${appointment.status === "WAITING" ? " is-primary" : ""}`} onClick={() => onOpen(appointment)}>
                          {appointment.status === "WAITING" ? "Tiếp nhận" : appointment.status === "IN_PROGRESS" ? "Tiếp tục" : "Xem phiếu"}
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function QuickReception({
  appointments,
  onReceive,
}: {
  appointments: DoctorAppointment[];
  onReceive: (appointment: DoctorAppointment) => DoctorAppointment;
}) {
  const [cccd, setCccd] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");
  const [lookupSuccess, setLookupSuccess] = useState(false);
  const [lookupAppointment, setLookupAppointment] = useState<DoctorAppointment | null>(null);

  const findAppointment = (value: string) => {
    const normalized = value.trim().replace(/\s/g, "");
    setLookupSuccess(false);
    if (normalized.length < 6) {
      setLookupAppointment(null);
      setLookupMessage("Nhập đủ số CCCD để tra cứu lịch hẹn hôm nay.");
      return;
    }
    const found = appointments.find((appointment) => appointment.cccd === normalized || appointment.cccd.endsWith(normalized));
    if (!found) {
      setLookupAppointment(null);
      setLookupMessage("Không tìm thấy lịch hẹn phù hợp trong ngày hôm nay.");
      return;
    }
    setLookupAppointment(found);
    setLookupMessage("");
  };

  const simulateQrScan = () => {
    const firstWaiting = appointments.find((appointment) => appointment.status === "WAITING")
      ?? appointments.find((appointment) => appointment.status === "IN_PROGRESS");
    setLookupSuccess(false);
    if (!firstWaiting) {
      setLookupAppointment(null);
      setLookupMessage("Hiện không có lịch hẹn chờ tiếp nhận.");
      return;
    }
    setLookupAppointment(firstWaiting);
    setCccd(firstWaiting.cccd);
    setLookupMessage("");
  };

  const confirmReception = () => {
    if (!lookupAppointment) return;
    const wasWaiting = lookupAppointment.status === "WAITING";
    const updatedAppointment = onReceive(lookupAppointment);
    setLookupAppointment(updatedAppointment);
    setLookupSuccess(wasWaiting);
    setLookupMessage(wasWaiting
      ? `Đã tiếp nhận ${updatedAppointment.fullName}${updatedAppointment.queueNumber ? ` · số thứ tự ${updatedAppointment.queueNumber}` : ""}.`
      : updatedAppointment.status === "COMPLETED" ? "Lượt khám này đã hoàn tất." : "Lượt khám này đang được xử lý.");
  };

  return (
    <aside className="doctor-quick-card">
      <div className="doctor-card-heading">
        <div><span className="doctor-section-eyebrow">TRA CỨU LỊCH HẸN</span><h2>Tiếp nhận nhanh</h2></div>
        <span className="doctor-card-heading-icon"><UserCheck size={18} /></span>
      </div>
      <div className="doctor-qr-panel">
        <div className="doctor-qr-frame" aria-hidden="true">
          <span className="doctor-qr-corner corner-tl" /><span className="doctor-qr-corner corner-tr" />
          <span className="doctor-qr-corner corner-bl" /><span className="doctor-qr-corner corner-br" />
          <span className="doctor-qr-center"><CalendarDays size={24} /></span>
          <span className="doctor-qr-scan-line" />
        </div>
        <strong>Quét mã QR hẹn khám</strong>
        <span>Đưa mã QR vào giữa khung để tra cứu lịch hẹn.</span>
        <button type="button" className="doctor-button doctor-button--soft" onClick={simulateQrScan}>Quét QR</button>
      </div>
      <div className="doctor-or-divider"><span>hoặc tra cứu bằng CCCD</span></div>
      <form className="doctor-lookup-form" onSubmit={(event) => { event.preventDefault(); findAppointment(cccd); }}>
        <label htmlFor="doctor-cccd-search">Số CCCD</label>
        <div className="doctor-lookup-input">
          <Search size={16} aria-hidden="true" />
          <input id="doctor-cccd-search" inputMode="numeric" value={cccd} onChange={(event) => { setCccd(event.target.value); setLookupMessage(""); setLookupSuccess(false); setLookupAppointment(null); }} placeholder="Nhập 12 số CCCD" maxLength={12} />
        </div>
        <button type="submit" className="doctor-button doctor-button--primary doctor-lookup-button">Tra cứu lịch hẹn</button>
      </form>
      {lookupMessage && <p className={`doctor-lookup-message${lookupSuccess ? " is-success" : ""}`} role="status"><AlertCircle size={14} />{lookupMessage}</p>}
      {lookupAppointment && (
        <div className="doctor-lookup-result">
          <div className="doctor-lookup-result-top"><span className="doctor-result-check"><CheckCircle2 size={15} /></span><div><strong>Đã tìm thấy lịch hẹn</strong><span>{lookupAppointment.time} · {lookupAppointment.packageName}</span></div></div>
          <div className="doctor-lookup-person"><strong>{lookupAppointment.fullName}</strong><span>{lookupAppointment.gender} · {lookupAppointment.age} tuổi · {lookupAppointment.maskedCccd}</span><span className={`doctor-insurance-note insurance-${(lookupAppointment.insuranceStatus ?? "UNVERIFIED").toLowerCase()}`}><CheckCircle2 size={12} />{lookupAppointment.insuranceStatus === "VERIFIED" ? "BHYT đã đối soát" : lookupAppointment.insuranceStatus === "EXPIRED" ? "Thẻ BHYT cần kiểm tra" : "Chưa đối soát BHYT"}</span></div>
          {lookupAppointment.status === "WAITING" ? (
            <button type="button" className="doctor-button doctor-button--primary doctor-lookup-button" onClick={confirmReception}>Xác nhận tiếp nhận</button>
          ) : (
            <button type="button" className="doctor-button doctor-button--secondary doctor-lookup-button" onClick={confirmReception}>Xem trạng thái lượt khám</button>
          )}
        </div>
      )}
      <p className="doctor-quick-footnote">Chỉ tiếp nhận lịch hợp lệ trong ngày khám.</p>
    </aside>
  );
}

export default function DoctorReceptionPage() {
  const { user } = useAuth();
  const { section, setSection, activeAppointment, setActiveAppointment, intakeSessionKey } = useOutletContext<DoctorLayoutContext>();
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  const statusCounts = useMemo(() => appointments.reduce((counts, appointment) => {
    counts[appointment.status] += 1;
    return counts;
  }, { WAITING: 0, IN_PROGRESS: 0, COMPLETED: 0 }), [appointments]);

  const filteredAppointments = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("vi-VN");
    return appointments.filter((appointment) => {
      const matchesStatus = statusFilter === "ALL" || appointment.status === statusFilter;
      const matchesSearch = !normalized
        || appointment.fullName.toLocaleLowerCase("vi-VN").includes(normalized)
        || appointment.cccd.includes(normalized)
        || appointment.maskedPhone.includes(normalized);
      return matchesStatus && matchesSearch;
    });
  }, [appointments, search, statusFilter]);

  const handleAppointmentAction = (appointment: DoctorAppointment) => {
    if (appointment.status === "WAITING") {
      const queueNumber = appointments.filter((item) => item.status === "IN_PROGRESS").length + 1;
      const updatedAppointment = { ...appointment, status: "IN_PROGRESS" as const, queueNumber };
      setAppointments((items) => items.map((item) => item.id === appointment.id ? updatedAppointment : item));
      setActionNotice(`${appointment.fullName} đã được tiếp nhận · số thứ tự ${queueNumber}.`);
      setActiveAppointment(updatedAppointment);
      setSection("reception");
      return updatedAppointment;
    }

    if (appointment.status === "IN_PROGRESS") {
      setActiveAppointment(appointment);
      setSection("reception");
      return appointment;
    }

    setSection("records");
    return appointment;
  };

  const handleCompleteExam = (appointment: DoctorAppointment) => {
    setAppointments((items) => items.map((item) => item.id === appointment.id
      ? { ...item, status: "COMPLETED" }
      : item));
    setActionNotice(`${appointment.fullName} đã hoàn tất lượt khám.`);
    setActiveAppointment(null);
    setSection("today");
  };

  if (section === "reception") {
    return (
      <DoctorIntakeScreen
        key={`${activeAppointment?.id ?? "lookup"}-${intakeSessionKey}`}
        appointments={appointments}
        initialAppointment={activeAppointment}
        onReceive={handleAppointmentAction}
        onCompleteExam={handleCompleteExam}
        onBack={() => { setActiveAppointment(null); setSection("today"); }}
      />
    );
  }

  if (section === "account") {
    return <DoctorAccountPage />;
  }

  if (section === "records") {
    return <DoctorExamRecordsPage />;
  }

  if (section === "referrals") {
    return <DoctorReferralsPage />;
  }

  if (section !== "today") {
    return <div className="doctor-blank-screen" aria-hidden="true" />;
  }

  return (
    <section className="doctor-page-content">
      <div className="doctor-page-intro doctor-page-intro--dashboard">
        <div><span className="doctor-section-eyebrow">XIN CHÀO, {user?.fullName?.toLocaleUpperCase("vi-VN") || "BÁC SĨ"}</span><h2 className="doctor-page-title">Lịch khám hôm nay</h2><p className="doctor-page-subtitle">Theo dõi lịch hẹn và tình trạng tiếp nhận tại trạm y tế.</p></div>
        <span className="doctor-page-intro-meta doctor-location-pill"><MapPin size={17} /> {DOCTOR_WORKPLACE.station}</span>
      </div>

      <div className="doctor-stats-grid">
        <StatCard icon={CalendarDays} label="Lượt khám hôm nay" value={`${appointments.length} / ${DOCTOR_SHIFT_SUMMARY.dailyLimit}`} detail="Định mức tối đa theo bác sĩ" tone="teal" />
        <StatCard icon={Clock3} label="Chờ tiếp nhận" value={String(statusCounts.WAITING)} detail="Người dân đã có lịch hẹn" tone="amber" />
        <StatCard icon={Activity} label="Đang khám" value={String(statusCounts.IN_PROGRESS)} detail="Phiếu khám đang xử lý" tone="blue" />
        <StatCard icon={CheckCircle2} label="Hoàn tất" value={String(statusCounts.COMPLETED)} detail="Đã kết thúc lượt khám" tone="green" />
      </div>

      <div className="doctor-dashboard-grid">
        <section className="doctor-list-card">
          <div className="doctor-list-card-header">
            <div><span className="doctor-section-eyebrow">TRONG NGÀY</span><h2>Danh sách lịch hẹn</h2><p>{filteredAppointments.length} lượt hiển thị · tối đa {DOCTOR_SHIFT_SUMMARY.dailyLimit} lượt/ngày</p></div>
            <button type="button" className="doctor-view-all" onClick={() => setSection("records")}>Xem phiếu đã lập <ArrowRight size={15} /></button>
          </div>

          <div className="doctor-list-tools">
            <div className="doctor-filter-tabs" role="tablist" aria-label="Lọc trạng thái lịch khám">
              {FILTERS.map((filter) => <button key={filter.id} type="button" role="tab" aria-selected={statusFilter === filter.id} className={statusFilter === filter.id ? "is-active" : ""} onClick={() => setStatusFilter(filter.id)}>{filter.label}{filter.id !== "ALL" && <span>{statusCounts[filter.id]}</span>}</button>)}
            </div>
            <label className="doctor-list-search"><Search size={16} aria-hidden="true" /><input aria-label="Tìm theo tên hoặc CCCD" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên hoặc CCCD" /><kbd>⌕</kbd></label>
          </div>

          <AppointmentList appointments={filteredAppointments} allAppointments={appointments} onOpen={handleAppointmentAction} />
          <div className="doctor-list-footer"><span>Hiển thị {filteredAppointments.length} trên {appointments.length} lượt</span></div>
        </section>

        <QuickReception appointments={appointments} onReceive={handleAppointmentAction} />
      </div>

      {actionNotice && <div className="doctor-reception-notice" role="status"><CheckCircle2 size={16} />{actionNotice}<button type="button" aria-label="Đóng thông báo" onClick={() => setActionNotice("")}>×</button></div>}

      <div className="doctor-dashboard-footer">
        <div className="doctor-shift-summary"><span className="doctor-shift-summary-icon"><Users size={17} /></span><div><strong>Phân bổ lịch theo buổi</strong><span>Định mức tối đa 50 lượt khám mỗi ngày</span></div></div>
        <div className="doctor-shift-bars">
          <div className="doctor-shift-bar"><span>Sáng</span><div><i style={{ width: `${(appointments.filter((item) => item.slot === "Sáng").length / DOCTOR_SHIFT_SUMMARY.morningCapacity) * 100}%` }} /></div><strong>{appointments.filter((item) => item.slot === "Sáng").length}/{DOCTOR_SHIFT_SUMMARY.morningCapacity}</strong></div>
          <div className="doctor-shift-bar"><span>Chiều</span><div><i style={{ width: `${(appointments.filter((item) => item.slot === "Chiều").length / DOCTOR_SHIFT_SUMMARY.afternoonCapacity) * 100}%` }} /></div><strong>{appointments.filter((item) => item.slot === "Chiều").length}/{DOCTOR_SHIFT_SUMMARY.afternoonCapacity}</strong></div>
        </div>
      </div>
    </section>
  );
}
