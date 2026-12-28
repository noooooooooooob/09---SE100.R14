import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { CalendarPlus, Download, RefreshCw } from "lucide-react";
import axiosClient from "../../../../services/api/axiosClient";
import type { Appointment, AppointmentStatus } from "../../../../types/appointment";
import type { AppointmentOptions } from "../../uc05_book_appointment/booking/booking";
import QrCodeView, { downloadQrPng } from "../../uc08_share_health_record_qr_otp/share/QrCodeView";
import "./AppointmentsPage.css";

type TabType = "UPCOMING" | "COMPLETED" | "CANCELLED" | "FOLLOW_UP";
interface FollowUpAppointment {
  id: string;
  examCode: string;
  date: string | null;
  time: string | null;
  advice: string | null;
  status: string | null;
}
function getMessage(error: unknown) {
  if (!axios.isAxiosError(error) || !error.response?.data || typeof error.response.data !== "object") return "Không thể thực hiện thao tác. Vui lòng thử lại.";
  const body = error.response.data as { message?: unknown; detail?: unknown };
  return typeof body.message === "string" ? body.message : typeof body.detail === "string" ? body.detail : "Không thể thực hiện thao tác. Vui lòng thử lại.";
}
function tomorrow() {
  const d = new Date(); d.setDate(d.getDate() + 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function followUpSchedule({ date, time }: FollowUpAppointment) {
  if (!date) return "Chưa có ngày tái khám";
  const [year, month, day] = date.split("-");
  return time ? `${day}/${month}/${year} · ${time.slice(0, 5)}` : `${day}/${month}/${year}`;
}

export default function AppointmentsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpAppointment[]>([]);
  const [loadingFollowUps, setLoadingFollowUps] = useState(false);
  const [followUpsError, setFollowUpsError] = useState("");
  const [selectedFollowUpId, setSelectedFollowUpId] = useState("");
  const [activeTab, setActiveTab] = useState<TabType>("UPCOMING");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busyCode, setBusyCode] = useState("");
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [options, setOptions] = useState<AppointmentOptions | null>(null);
  const [clinicId, setClinicId] = useState("");
  const [newDate, setNewDate] = useState(tomorrow());
  const [newShiftId, setNewShiftId] = useState("");
  const [actionError, setActionError] = useState("");
  const refresh = () => setAttempt(value => value + 1);
  const routeState = location.state as { selectedAppointmentCode?: unknown; createdCode?: unknown } | null;
  const requestedCode = typeof routeState?.selectedAppointmentCode === "string"
    ? routeState.selectedAppointmentCode
    : typeof routeState?.createdCode === "string" ? routeState.createdCode : "";

  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError("");
    axiosClient.get<Appointment[]>("/api/v1/citizen/appointments", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setAppointments(data);
        setSelectedId(current => data.some(item => item.id === current) ? current : data[0]?.id ?? "");
      })
      .catch(cause => { if (!controller.signal.aborted) setError(getMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (activeTab !== "FOLLOW_UP") return;
    const controller = new AbortController();
    setLoadingFollowUps(true);
    setFollowUpsError("");
    axiosClient.get<FollowUpAppointment[]>("/api/v1/citizen/follow-ups", { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setFollowUps(data); })
      .catch(cause => { if (!controller.signal.aborted) setFollowUpsError(getMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoadingFollowUps(false); });
    return () => controller.abort();
  }, [activeTab, attempt]);

  useEffect(() => {
    if (!requestedCode || loading) return;

    const target = appointments.find(item => item.code === requestedCode);
    if (target) {
      setSelectedId(target.id);
      setActiveTab(target.status === "COMPLETED" ? "COMPLETED" : target.status === "CANCELLED" ? "CANCELLED" : "UPCOMING");
    }

    // Consume navigation state so reloading or revisiting this route does not reopen an old selection.
    navigate(location.pathname + location.search + location.hash, { replace: true, state: null });
  }, [appointments, loading, location.hash, location.pathname, location.search, navigate, requestedCode]);

  useEffect(() => {
    if (!rescheduleTarget) return;
    const controller = new AbortController(); setActionError("");
    axiosClient.get<AppointmentOptions>("/api/v1/citizen/appointments/options", {
      params: { packageCode: rescheduleTarget.packageCode, fromDate: newDate, excludeBookingCode: rescheduleTarget.code }, signal: controller.signal
    }).then(response => {
      if (!controller.signal.aborted) {
        setOptions(response.data);
        setClinicId(current => response.data.clinics.some(c => c.id === current) ? current : rescheduleTarget.stationId);
      }
    }).catch(cause => { if (!controller.signal.aborted) setActionError(getMessage(cause)); });
    return () => controller.abort();
  }, [rescheduleTarget, newDate]);

  const filtered = useMemo(() => appointments.filter(item =>
    activeTab === "UPCOMING" ? item.status === "CONFIRMED" || item.status === "PENDING"
      : activeTab === "COMPLETED" ? item.status === "COMPLETED" : item.status === "CANCELLED"
  ), [appointments, activeTab]);
  const selected = filtered.find(item => item.id === selectedId) ?? filtered[0] ?? null;
  const selectedFollowUp = followUps.find(item => item.id === selectedFollowUpId) ?? followUps[0] ?? null;
  const upcomingCount = appointments.filter(item => item.status === "CONFIRMED" || item.status === "PENDING").length;
  const canModify = Boolean(selected && selected.hoursRemaining >= 24 && selected.status !== "COMPLETED");
  const cancel = async (item: Appointment) => {
    if (!window.confirm("Xác nhận hủy lịch " + item.code + "? Mã QR hẹn khám sẽ bị vô hiệu hóa.")) return;
    setBusyCode(item.code); setError("");
    try { await axiosClient.patch("/api/v1/citizen/appointments/" + encodeURIComponent(item.code) + "/cancel"); refresh(); }
    catch (cause) { setError(getMessage(cause)); } finally { setBusyCode(""); }
  };
  const openReschedule = (item: Appointment) => {
    setRescheduleTarget(item); setNewDate(tomorrow()); setClinicId(item.stationId);
    setNewShiftId(""); setOptions(null); setActionError("");
  };
  const availableShifts = options?.shifts.filter(item => item.clinicId === clinicId && item.date === newDate) ?? [];
  useEffect(() => {
    if (!availableShifts.some(item => item.id === newShiftId)) setNewShiftId(availableShifts[0]?.id ?? "");
  }, [availableShifts, newShiftId]);
  const confirmReschedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rescheduleTarget || !newShiftId) return;
    setBusyCode(rescheduleTarget.code); setActionError("");
    try {
      await axiosClient.patch("/api/v1/citizen/appointments/" + encodeURIComponent(rescheduleTarget.code) + "/reschedule", { newShiftId });
      setRescheduleTarget(null); refresh();
    } catch (cause) { setActionError(getMessage(cause)); } finally { setBusyCode(""); }
  };
  const statusLabel: Record<AppointmentStatus, string> = {
    CONFIRMED: "ĐÃ XÁC NHẬN", PENDING: "CHỜ XÁC NHẬN", COMPLETED: "ĐÃ KHÁM", CANCELLED: "ĐÃ HỦY"
  };
  const badge = (status: AppointmentStatus) => <span className={"appt-badge " + status.toLowerCase()}>{statusLabel[status]}</span>;
  if (loading) return <div className="appt-page"><p className="appt-empty">Đang tải lịch hẹn…</p></div>;

  return <div className="appt-page">
    <div className="appt-header"><div><h1>Lịch hẹn của tôi</h1><p>Theo dõi và thay đổi lịch trước giờ khám tối thiểu 24 giờ.</p></div><span className="appt-count-badge">SẮP TỚI: {String(upcomingCount).padStart(2, "0")}</span></div>
    {error && <p className="appt-error" role="alert">{error} <button type="button" onClick={refresh}>Tải lại</button></p>}
    <div className="appt-tabs" role="tablist">
      <button type="button" className={"appt-tab " + (activeTab === "UPCOMING" ? "active" : "")} onClick={() => setActiveTab("UPCOMING")}>Sắp tới</button>
      <button type="button" className={"appt-tab " + (activeTab === "COMPLETED" ? "active" : "")} onClick={() => setActiveTab("COMPLETED")}>Đã hoàn thành</button>
      <button type="button" className={"appt-tab " + (activeTab === "CANCELLED" ? "active" : "")} onClick={() => setActiveTab("CANCELLED")}>Đã hủy</button>
      <button type="button" className={"appt-tab " + (activeTab === "FOLLOW_UP" ? "active" : "")} onClick={() => setActiveTab("FOLLOW_UP")}>Lịch tái khám</button>
    </div>
    <div className="appt-grid">
      <section className="appt-card"><h2 className="appt-card-title">{activeTab === "FOLLOW_UP" ? "Danh sách lịch tái khám" : "Danh sách phiếu đăng ký"}</h2>
        {activeTab === "FOLLOW_UP" ? (loadingFollowUps ? <p role="status">Đang tải lịch tái khám…</p>
          : followUpsError ? <p className="appt-error" role="alert">{followUpsError} <button type="button" onClick={refresh}>Tải lại</button></p>
          : !followUps.length ? <div className="appt-empty"><p>Chưa có lịch tái khám nào được bác sĩ đặt.</p></div>
          : <div className="appt-list">{followUps.map(item => (
            <button type="button" key={item.id} className={"appt-item " + (selectedFollowUp?.id === item.id ? "selected" : "")}
              onClick={() => setSelectedFollowUpId(item.id)}>
              <span className="appt-badge confirmed">TÁI KHÁM</span>
              <h3>Lịch tái khám</h3>
              <p className="appt-item-meta">{followUpSchedule(item)}</p>
            </button>
          ))}</div>)
          : filtered.length === 0 ? <div className="appt-empty"><p>Không có lịch hẹn nào trong mục này.</p>{activeTab === "UPCOMING" && <Link to="/citizen/book-appointment"><CalendarPlus size={16}/>Đặt lịch khám</Link>}</div>
          : <div className="appt-list">{filtered.map(item => <button type="button" key={item.id} className={"appt-item " + (selected?.id === item.id ? "selected" : "")} onClick={() => setSelectedId(item.id)}>{badge(item.status)}<h3>{item.packageName}</h3><p className="appt-item-meta">{item.code} · {item.date}, {item.startTimeShort}</p></button>)}</div>}
        {selected && activeTab === "UPCOMING" && <div className="appt-list-footer"><p className="appt-selected-code">Lịch được chọn: {selected.code}</p><div className="appt-actions"><button type="button" className="appt-btn-outline" disabled={!canModify || busyCode === selected.code} onClick={() => openReschedule(selected)}><RefreshCw size={15}/>Đổi lịch</button><button type="button" className="appt-btn-outline appt-btn-danger" disabled={!canModify || busyCode === selected.code} onClick={() => cancel(selected)}>{busyCode === selected.code ? "Đang xử lý…" : "Hủy lịch"}</button></div></div>}
      </section>
      <section className="appt-card"><h2 className="appt-card-title">Chi tiết lịch hẹn</h2>
        {activeTab === "FOLLOW_UP" ? selectedFollowUp && !loadingFollowUps && !followUpsError ? (
          <>
            <h3 className="appt-detail-name">Lịch tái khám</h3>
            <div className="appt-detail-info">
              <div><strong>{followUpSchedule(selectedFollowUp)}</strong></div>
              <div>Phiếu khám liên quan: {selectedFollowUp.examCode}</div>
              {selectedFollowUp.advice && <div><strong>Lời dặn:</strong> {selectedFollowUp.advice}</div>}
            </div>
          </>
        ) : <div className="appt-empty"><p>Chọn lịch tái khám để xem chi tiết.</p></div>
        : selected ? <><h3 className="appt-detail-name">{selected.packageName}</h3>{badge(selected.status)}<p className="appt-note">{selected.laKhamMienPhi ? "Lịch sử dụng lượt khám sàng lọc miễn phí." : "Lịch không sử dụng lượt khám sàng lọc miễn phí."}</p><div className="appt-detail-info"><div><strong>{selected.date} · {selected.timeSlot}</strong></div><div>{selected.locationName}</div><div>{selected.address || "Chưa có địa chỉ"}</div><div>Mã hẹn: {selected.code}</div></div>
          {selected.status === "CONFIRMED" && /^[\x20-\x7E]{1,17}$/.test(selected.qrCodeValue)
            ? <div className="appt-qr-panel"><QrCodeView value={selected.qrCodeValue} label={`Mã QR tiếp nhận phiếu ${selected.code}`} className="appt-qr"/><div><strong>Mã QR tiếp nhận</strong><span>Xuất trình mã này tại trạm y tế.</span><code>{selected.code}</code><button type="button" className="appt-qr-download" onClick={() => downloadQrPng(selected.qrCodeValue, `qr-hen-kham-${selected.code}.png`)}><Download size={14}/>Tải ảnh QR</button></div></div>
            : <p className="appt-qr-unavailable">{selected.status === "CANCELLED" ? "Mã QR đã bị vô hiệu hóa theo trạng thái phiếu." : selected.status === "COMPLETED" ? "Lịch đã hoàn thành; mã QR tiếp nhận không còn hiển thị." : `Mã QR chưa khả dụng cho phiếu cũ. Mã hẹn: ${selected.code}`}</p>}
          {activeTab === "UPCOMING" && <><div className={"appt-rule-box " + (!canModify ? "locked" : "")}><strong>{canModify ? "Có thể đổi hoặc hủy lịch" : "Đã khóa thao tác đổi / hủy lịch"}</strong><span>{canModify ? "Còn " + selected.hoursRemaining + " giờ đến giờ khám." : "Chỉ còn " + selected.hoursRemaining + " giờ (cần tối thiểu 24 giờ)."}</span></div><div className="appt-detail-actions"><button type="button" className="appt-btn-primary" disabled={!canModify} onClick={() => openReschedule(selected)}>Đổi lịch</button><button type="button" className="appt-btn-outline appt-btn-danger" disabled={!canModify} onClick={() => cancel(selected)}>Hủy lịch</button></div></>}
        </> : <div className="appt-empty"><p>Chọn lịch hẹn để xem chi tiết.</p></div>}
      </section>
    </div>
    {rescheduleTarget && <div className="appt-modal-backdrop" onClick={() => setRescheduleTarget(null)}><div className="appt-modal" onClick={event => event.stopPropagation()}><h3>Dời lịch khám ({rescheduleTarget.code})</h3><p className="appt-note">Chọn ca khám còn chỉ tiêu. Lịch mới chỉ được lưu nếu hệ thống xác nhận còn chỗ.</p>
      <form className="appt-modal-form" onSubmit={confirmReschedule}><label><span>Trạm y tế</span><select value={clinicId} onChange={event => setClinicId(event.target.value)}>{options?.clinics.map(clinic => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label><label><span>Ngày khám</span><input type="date" value={newDate} min={tomorrow()} onChange={event => setNewDate(event.target.value)} required/></label><label><span>Khung giờ còn chỗ</span><select value={newShiftId} onChange={event => setNewShiftId(event.target.value)} required>{availableShifts.map(shift => <option key={shift.id} value={shift.id}>{shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)} · {shift.laKhamMienPhi ? "Miễn phí" : "Khám thường"} (còn {shift.remainingSeats} chỗ)</option>)}</select></label>{!availableShifts.length && <p className="appt-note">Không có ca trống theo lựa chọn này.</p>}{actionError && <p className="appt-error" role="alert">{actionError}</p>}<div className="appt-detail-actions"><button className="appt-btn-primary" type="submit" disabled={!newShiftId || Boolean(busyCode)}>{busyCode ? "Đang lưu…" : "Xác nhận dời lịch"}</button><button className="appt-btn-outline" type="button" onClick={() => setRescheduleTarget(null)}>Đóng</button></div></form>
    </div></div>}
  </div>;
}
