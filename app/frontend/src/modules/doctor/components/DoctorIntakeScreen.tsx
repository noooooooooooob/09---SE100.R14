import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  IdCard,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import DoctorPatientRecordsScreen from "./DoctorPatientRecordsScreen";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import { DOCTOR_WORKPLACE } from "../data/doctorMockData";
import type { DoctorAppointment } from "../types/doctor";
import "./DoctorIntakeScreen.css";

type LookupMode = "QR" | "CCCD";

interface DoctorIntakeScreenProps {
  appointments: DoctorAppointment[];
  initialAppointment?: DoctorAppointment | null;
  onReceive: (appointment: DoctorAppointment) => DoctorAppointment;
  onCompleteExam: (appointment: DoctorAppointment) => void;
  onBack: () => void;
}

function getAppointmentProblem(appointment: DoctorAppointment) {
  if (appointment.insuranceStatus === "EXPIRED") return "Thẻ BHYT không hợp lệ; chưa thể xác nhận tiếp nhận.";
  if (appointment.insuranceStatus !== "VERIFIED") return "Chưa đối soát được BHYT; cần kiểm tra trước khi tiếp nhận.";
  if (appointment.status === "COMPLETED") return "Lịch hẹn này đã hoàn tất khám.";
  if (appointment.status === "IN_PROGRESS" && !appointment.queueNumber) return "Lịch hẹn này đã được tiếp nhận trước đó.";
  return "";
}

export default function DoctorIntakeScreen({ appointments, initialAppointment = null, onReceive, onCompleteExam, onBack }: DoctorIntakeScreenProps) {
  const [mode, setMode] = useState<LookupMode>("QR");
  const [cccd, setCccd] = useState("");
  const [appointment, setAppointment] = useState<DoctorAppointment | null>(initialAppointment);
  const [lookupError, setLookupError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showPatientRecord, setShowPatientRecord] = useState(initialAppointment?.status === "IN_PROGRESS");

  const clearResult = () => {
    setAppointment(null);
    setLookupError("");
    setSuccessMessage("");
  };

  const showAppointment = (match: DoctorAppointment | undefined) => {
    setSuccessMessage("");
    if (!match) {
      setAppointment(null);
      setLookupError("Không tìm thấy lịch hẹn hợp lệ trong ngày hôm nay. Kiểm tra lại mã QR hoặc CCCD.");
      return;
    }
    setAppointment(match);
    setLookupError("");
  };

  const lookupByCccd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = cccd.trim().replace(/\s/g, "");
    if (!/^\d{12}$/.test(value)) {
      setAppointment(null);
      setSuccessMessage("");
      setLookupError("CCCD cần gồm đúng 12 chữ số.");
      return;
    }
    showAppointment(appointments.find((item) => item.cccd === value));
  };

  const simulateQrLookup = () => {
    const firstWaiting = appointments.find((item) => item.status === "WAITING");
    showAppointment(firstWaiting);
  };

  const confirmReception = () => {
    if (!appointment || getAppointmentProblem(appointment)) return;
    const received = onReceive(appointment);
    setAppointment(received);
    setSuccessMessage(received.queueNumber
      ? `Đã tiếp nhận ${received.fullName}. Số thứ tự khám: ${received.queueNumber}.`
      : `Đã tiếp nhận ${received.fullName}.`);
    setShowPatientRecord(true);
  };

  const problem = appointment ? getAppointmentProblem(appointment) : "";

  if (appointment && showPatientRecord) {
    return <DoctorPatientRecordsScreen appointment={appointment} onBack={() => setShowPatientRecord(false)} onCompleteExam={() => onCompleteExam(appointment)} />;
  }

  return (
    <section className="doctor-intake-page">
      <div className="doctor-intake-heading">
        <div>
          <span className="doctor-section-eyebrow">TIẾP NHẬN NGƯỜI DÂN</span>
          <h2 className="doctor-page-title">Tiếp nhận người dân</h2>
          <p className="doctor-page-subtitle">Quét mã QR hoặc tra cứu CCCD để mở đúng lịch hẹn và hồ sơ người dân.</p>
        </div>
        <div className="doctor-intake-station doctor-location-pill"><MapPin size={17} /><span>{DOCTOR_WORKPLACE.station}</span></div>
      </div>

      <DoctorWorkflowStepper currentStep={1} completedThrough={0} />

      <div className="doctor-intake-grid">
        <section className="doctor-intake-search-card">
          <div className="doctor-intake-card-heading">
            <div><span className="doctor-section-eyebrow">TRA CỨU LỊCH HẸN</span><h3>Xác định người dân</h3><p>Chọn một trong hai cách để tra cứu.</p></div>
            <span className="doctor-intake-heading-icon"><IdCard size={20} /></span>
          </div>

          <div className="doctor-intake-mode-tabs" role="tablist" aria-label="Chọn cách tra cứu">
            <button type="button" role="tab" aria-selected={mode === "QR"} className={mode === "QR" ? "is-active" : ""} onClick={() => { setMode("QR"); clearResult(); }}><QrCode size={17} /> Quét mã QR</button>
            <button type="button" role="tab" aria-selected={mode === "CCCD"} className={mode === "CCCD" ? "is-active" : ""} onClick={() => { setMode("CCCD"); clearResult(); }}><IdCard size={17} /> Nhập CCCD</button>
          </div>

          {mode === "QR" ? (
            <div className="doctor-intake-qr-content">
              <div className="doctor-intake-qr-frame">
                <span className="doctor-intake-qr-corner corner-tl" /><span className="doctor-intake-qr-corner corner-tr" />
                <span className="doctor-intake-qr-corner corner-bl" /><span className="doctor-intake-qr-corner corner-br" />
                <span className="doctor-intake-qr-icon"><QrCode size={42} strokeWidth={1.5} /></span>
                <span className="doctor-intake-qr-scan" />
                <strong>Đưa mã QR hẹn khám vào khung</strong>
                <small>Mã QR cần còn hiệu lực và đúng ngày hẹn.</small>
              </div>
              <button type="button" className="doctor-button doctor-button--primary doctor-intake-main-button" onClick={simulateQrLookup}><Search size={17} /> Quét QR</button>
            </div>
          ) : (
            <form className="doctor-intake-cccd-form" onSubmit={lookupByCccd}>
              <label htmlFor="intake-cccd">Số căn cước công dân</label>
              <div className="doctor-intake-cccd-input"><IdCard size={19} /><input id="intake-cccd" inputMode="numeric" autoComplete="off" maxLength={12} value={cccd} onChange={(event) => { setCccd(event.target.value.replace(/\D/g, "")); setLookupError(""); setSuccessMessage(""); }} placeholder="Nhập đủ 12 chữ số CCCD" /></div>
              <span className="doctor-intake-helper">Trong MVP, có thể nhập tay số CCCD thay cho quét chip.</span>
              <button type="submit" className="doctor-button doctor-button--primary doctor-intake-main-button"><Search size={17} /> Tra cứu lịch hẹn</button>
            </form>
          )}

          <div className="doctor-intake-privacy-note"><ShieldCheck size={16} /><span>Chỉ mở hồ sơ khi phiếu hẹn hợp lệ trong ngày khám.</span></div>
        </section>

        <section className="doctor-intake-result-card" aria-live="polite">
          <div className="doctor-intake-card-heading doctor-intake-result-heading">
            <div><span className="doctor-section-eyebrow">KẾT QUẢ TRA CỨU</span><h3>Thông tin người dân</h3><p>Thông tin lịch hẹn và điều kiện tiếp nhận.</p></div>
            {appointment && !problem && <span className="doctor-intake-valid-badge"><CheckCircle2 size={15} /> Đã xác minh</span>}
          </div>

          {!appointment && !lookupError && (
            <div className="doctor-intake-empty-result">
              <span className="doctor-intake-empty-icon"><UserRound size={28} /></span>
              <strong>Chưa có thông tin tra cứu</strong>
              <span>Quét mã QR hoặc nhập CCCD để bắt đầu tiếp nhận.</span>
            </div>
          )}

          {lookupError && (
            <div className="doctor-intake-error-state" role="alert">
              <span className="doctor-intake-error-icon"><AlertTriangle size={23} /></span>
              <strong>Chưa thể tiếp nhận</strong>
              <p>{lookupError}</p>
              <small>QR hết hạn, phiếu đã hủy hoặc lịch hẹn khác ngày cũng sẽ bị từ chối.</small>
            </div>
          )}

          {appointment && (
            <div className="doctor-intake-result-content">
              <div className="doctor-intake-person-card">
                <span className="doctor-intake-person-avatar"><UserRound size={25} /></span>
                <div><strong>{appointment.fullName}</strong><span>{appointment.gender} · {appointment.age} tuổi</span></div>
                <span className="doctor-intake-person-code">{appointment.maskedCccd}</span>
              </div>

              <div className="doctor-intake-appointment-details">
                <div><span><FileText size={15} /> Mã lịch hẹn</span><strong>{appointment.id}</strong></div>
                <div><span><CalendarDays size={15} /> Gói khám</span><strong>{appointment.packageName}</strong></div>
                <div><span><Clock3 size={15} /> Giờ hẹn</span><strong>{appointment.time} · Buổi {appointment.slot.toLowerCase()}</strong></div>
                <div><span><MapPin size={15} /> Trạm y tế</span><strong>{DOCTOR_WORKPLACE.station}</strong></div>
              </div>

              <div className={`doctor-intake-insurance${appointment.insuranceStatus === "VERIFIED" ? " is-valid" : " is-invalid"}`}>
                {appointment.insuranceStatus === "VERIFIED" ? <ShieldCheck size={18} /> : <AlertTriangle size={18} />}
                <div><strong>{appointment.insuranceStatus === "VERIFIED" ? "BHYT đã đối soát" : appointment.insuranceStatus === "EXPIRED" ? "BHYT không hợp lệ" : "Chưa đối soát BHYT"}</strong><span>{appointment.insuranceStatus === "VERIFIED" ? "Lịch hẹn đủ điều kiện tiếp nhận." : "Cần kiểm tra điều kiện trước khi tiếp nhận."}</span></div>
              </div>

              {problem && <div className="doctor-intake-blocked-message" role="status"><AlertTriangle size={16} />{problem}</div>}
              {successMessage && <div className="doctor-intake-success-message" role="status"><CheckCircle2 size={16} />{successMessage}</div>}

              {appointment.status === "WAITING" && appointment.insuranceStatus === "VERIFIED" && (
                <button type="button" className="doctor-button doctor-button--primary doctor-intake-confirm-button" onClick={confirmReception}>
                  <CheckCircle2 size={17} /> Xác nhận tiếp nhận
                </button>
              )}
              {appointment.status === "IN_PROGRESS" && appointment.queueNumber && (
                <>
                  <div className="doctor-intake-queue-number"><span>Số thứ tự khám</span><strong>{appointment.queueNumber}</strong></div>
                  <button type="button" className="doctor-button doctor-button--secondary doctor-intake-confirm-button" onClick={() => setShowPatientRecord(true)}>
                    <FileText size={17} /> Xem hồ sơ sức khỏe
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="doctor-intake-bottom-bar">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại lịch hôm nay</button>
      </div>
    </section>
  );
}
