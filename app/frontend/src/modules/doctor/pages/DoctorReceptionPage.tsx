import { Activity, CalendarDays, CheckCircle2, ChevronRight, Clock3, IdCard, QrCode, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import DoctorIntakeScreen from "../components/DoctorIntakeScreen";
import { doctorApi, doctorRequestError, type DoctorSchedule } from "../services/doctorApi";
import type { AppointmentStatus, DoctorAppointment, DoctorLayoutContext, ReceptionMethod } from "../types/doctor";
import DoctorAccountPage from "./DoctorAccountPage";
import DoctorExamRecordsPage from "./DoctorExamRecordsPage";
import DoctorReferralsPage from "./DoctorReferralsPage";
import DoctorSharedRecordPage from "./DoctorSharedRecordPage";
import "./DoctorReceptionPage.css";

const statuses = {
  WAITING: "Chờ tiếp nhận",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Hoàn tất",
} satisfies Record<AppointmentStatus, string>;

const statLabels = [
  ["WAITING", Clock3, "amber"],
  ["IN_PROGRESS", Activity, "blue"],
  ["COMPLETED", CheckCircle2, "green"],
] as const;

const scheduleDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "full",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function DoctorReceptionPage() {
  const layout = useOutletContext<DoctorLayoutContext>();
  const { section, setStationName } = layout;
  const [schedule, setSchedule] = useState<DoctorSchedule>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppointmentStatus | "ALL">("ALL");
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (section !== "today") {
      setSchedule(undefined);
      setLoading(true);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void doctorApi.today(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setSchedule(result);
      setStationName(result.stationName || result.stationCode);
    }).catch((reason) => {
      if (!controller.signal.aborted) setError(doctorRequestError(reason, "Không tải được lịch khám hôm nay."));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [section, reloadCount, setStationName]);

  const openIntake = (mode: ReceptionMethod, initial: DoctorAppointment | null = null) => {
    layout.setLookupMode(mode);
    layout.setActiveAppointment(initial);
    layout.setSection("reception");
  };

  const returnToSchedule = () => {
    layout.setActiveAppointment(null);
    layout.setSection("today");
  };

  const updateSchedule = (received: DoctorAppointment) => {
    setSchedule((current) => current && {
      ...current,
      appointments: current.appointments.some((row) => row.id === received.id)
        ? current.appointments.map((row) => row.id === received.id ? received : row)
        : [...current.appointments, received],
    });
  };

  if (section === "reception") {
    return <DoctorIntakeScreen key={`${layout.activeAppointment?.id ?? "lookup"}-${layout.intakeSessionKey}`}
      initialAppointment={layout.activeAppointment} initialMode={layout.lookupMode} station={layout.stationName}
      onReceived={updateSchedule} onBack={returnToSchedule} onCompleteExam={returnToSchedule} />;
  }
  if (section === "account") return <DoctorAccountPage />;
  if (section === "shared-record") return <DoctorSharedRecordPage />;
  if (section === "records") return <DoctorExamRecordsPage />;
  if (section === "referrals") return <DoctorReferralsPage />;

  const appointments = schedule?.appointments ?? [];
  const counts = appointments.reduce((result, item) => {
    result[item.status]++;
    return result;
  }, { WAITING: 0, IN_PROGRESS: 0, COMPLETED: 0 });
  const keyword = search.trim().toLocaleLowerCase("vi-VN");
  const selected = appointments.filter((appointment) =>
    (status === "ALL" || appointment.status === status)
    && [appointment.fullName, appointment.maskedCccd, appointment.id].some((value) => value.toLocaleLowerCase("vi-VN").includes(keyword)));

  return (
    <section className="doctor-page-content" aria-labelledby="doctor-schedule-title">
      <div className="doctor-page-intro doctor-page-intro--dashboard">
        <div>
          <h1 className="doctor-page-title" id="doctor-schedule-title">Lịch khám hôm nay</h1>
          <p className="doctor-page-subtitle">{layout.stationName || "Lịch hẹn thuộc các ca được phân công."}</p>
        </div>
        {schedule && <time className="doctor-location-pill" dateTime={schedule.date}>
          <CalendarDays size={15} aria-hidden="true" />{scheduleDateFormatter.format(new Date(`${schedule.date}T00:00:00+07:00`))}
        </time>}
      </div>
      <div className="doctor-stats-grid">
        <article className="doctor-stat-card stat-primary"><span className="doctor-stat-icon"><CalendarDays size={18} aria-hidden="true" /></span>
          <div className="doctor-stat-copy"><span>Lượt khám hôm nay</span><strong>{schedule ? `${appointments.length} / ${schedule.dailyLimit}` : "—"}</strong>
            <small>Định mức theo bác sĩ</small></div></article>
        {statLabels.map(([key, Icon, tone]) => <article key={key} className={`doctor-stat-card stat-${tone}`}>
          <span className="doctor-stat-icon"><Icon size={18} aria-hidden="true" /></span>
          <div className="doctor-stat-copy"><span>{statuses[key]}</span><strong>{schedule ? counts[key] : "—"}</strong></div>
        </article>)}
      </div>

      <div className="doctor-dashboard-grid">
        <section className="doctor-list-card" aria-busy={loading}>
          <div className="doctor-list-card-header"><div><h2>Danh sách lịch hẹn</h2>
            {schedule && <p>{selected.length} trên {appointments.length} lượt</p>}</div>
            <button type="button" className="doctor-view-all" disabled={loading} onClick={() => { setSchedule(undefined); setReloadCount((count) => count + 1); }}>
              Tải lại lịch
            </button>
          </div>
          <div className="doctor-list-tools">
            <div className="doctor-filter-tabs" role="tablist" aria-label="Lọc trạng thái lịch khám">
              {(["ALL", "WAITING", "IN_PROGRESS", "COMPLETED"] as const).map((filter) =>
                <button key={filter} type="button" role="tab" aria-selected={status === filter} className={status === filter ? "is-active" : ""}
                  onClick={() => setStatus(filter)}>{filter === "ALL" ? "Tất cả" : statuses[filter]}</button>)}
            </div>
            <label className="doctor-list-search"><Search size={16} /><input aria-label="Tìm tên, mã lịch hoặc số cuối CCCD"
              placeholder="Tên, mã lịch hoặc số cuối CCCD" value={search} onChange={(event) => setSearch(event.currentTarget.value)} /></label>
          </div>
          {error && <p className="doctor-lookup-message" role="alert">{error}</p>}
          {loading && <div className="doctor-list-empty" role="status">Đang tải lịch khám…</div>}
          {!loading && !error && selected.length === 0 && <div className="doctor-list-empty"><CalendarDays size={22} />
            <strong>{appointments.length ? "Không tìm thấy lịch phù hợp" : "Chưa có lịch hẹn hôm nay"}</strong></div>}

          <div className="doctor-appointment-groups">
            {(["Sáng", "Chiều"] as const).map((slot) => {
              const items = selected.filter((row) => row.slot === slot);
              if (!items.length) return null;
              return <section className="doctor-appointment-group" key={slot}>
                <div className="doctor-appointment-group-heading"><span className="doctor-time-icon"><Clock3 size={16} /></span>
                  <strong>Buổi {slot.toLowerCase()}</strong><span className="doctor-slot-capacity">{items.length} lượt</span></div>
                <div className="doctor-table-scroll"><table className="doctor-appointment-table">
                  <thead><tr><th>Giờ</th><th>Người dân</th><th>Gói khám</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                  <tbody>{items.map((item) => <tr key={item.id}>
                    <td className="doctor-time-cell">{item.time}</td>
                    <td><div className="doctor-person-cell"><strong>{item.fullName}</strong><span>
                      {[item.maskedCccd, item.age == null ? null : `${item.age} tuổi`, item.maskedPhone].filter(Boolean).join(" · ")}</span></div></td>
                    <td><span className="doctor-package-name">{item.packageName}</span></td>
                    <td><span className={`doctor-status-badge status-${item.status.toLowerCase()}`}>{statuses[item.status]}
                      {item.queueNumber ? ` · STT ${item.queueNumber}` : ""}</span></td>
                    <td className="doctor-action-cell"><button type="button" className={`doctor-row-action${item.status === "WAITING" ? " is-primary" : ""}`}
                      onClick={() => item.status === "COMPLETED" ? layout.setSection("records") : openIntake("QR", item)}>
                      {item.status === "WAITING" ? "Tiếp nhận" : item.status === "IN_PROGRESS" ? "Tiếp tục" : "Xem phiếu"}<ChevronRight size={15} />
                    </button></td>
                  </tr>)}</tbody>
                </table></div>
              </section>;
            })}
          </div>
        </section>
        <aside className="doctor-quick-card">
          <div className="doctor-card-heading"><h2>Tiếp nhận nhanh</h2></div>
          <div className="doctor-quick-actions">
            <button type="button" className="doctor-button doctor-button--primary" onClick={() => openIntake("QR")}>
              <QrCode size={17} aria-hidden="true" />Tra cứu bằng QR
            </button>
            <button type="button" className="doctor-button doctor-button--secondary" onClick={() => openIntake("CCCD")}>
              <IdCard size={17} aria-hidden="true" />Tra cứu bằng CCCD
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
