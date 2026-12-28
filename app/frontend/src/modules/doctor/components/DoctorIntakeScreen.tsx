import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, IdCard, MapPin, QrCode, Search, ShieldCheck, UserRound } from "lucide-react";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { doctorApi, doctorRequestError, type ReceptionProof } from "../services/doctorApi";
import type { DoctorAppointment, ReceptionMethod } from "../types/doctor";
import DoctorPatientRecordsScreen, { type DoctorRecordEntry } from "./DoctorPatientRecordsScreen";
import DoctorQrReader from "./DoctorQrReader";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorIntakeScreen.css";

interface DoctorIntakeScreenProps {
  initialAppointment: DoctorAppointment | null;
  initialMode: ReceptionMethod;
  station: string;
  onReceived: (appointment: DoctorAppointment) => void;
  onCompleteExam: () => void;
  onBack: () => void;
}

function eligibility(appointment: DoctorAppointment) {
  if (appointment.coverageSource === "NGAN_SACH") return "Thuộc nhóm được ngân sách hỗ trợ";
  if (appointment.insuranceStatus === "VERIFIED") return "BHYT đã đối soát";
  if (appointment.insuranceStatus === "EXPIRED") return "Thẻ BHYT hết hạn";
  if (appointment.insuranceStatus === "INVALID") return "Thẻ BHYT không hợp lệ";
  return "Chưa có kết quả đối soát BHYT";
}

export default function DoctorIntakeScreen({
  initialAppointment, initialMode, station, onReceived, onCompleteExam, onBack,
}: DoctorIntakeScreenProps) {
  const [mode, setMode] = useState(initialMode);
  const [value, setValue] = useState("");
  const [appointment, setAppointment] = useState<DoctorAppointment | null>(
    initialAppointment?.examCode ? initialAppointment : null,
  );
  const [proof, setProof] = useState<ReceptionProof | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recordEntry, setRecordEntry] = useState<DoctorRecordEntry | null>(
    initialAppointment?.examCode && initialAppointment.status === "IN_PROGRESS" ? "profile" : null,
  );
  const requestPending = useRef(false);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [recordEntry]);

  const perform = async (operation: () => Promise<void>) => {
    if (requestPending.current) return;
    requestPending.current = true;
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (failure) {
      setError(doctorRequestError(failure, "Không thể xử lý yêu cầu tiếp nhận. Vui lòng thử lại."));
    } finally {
      requestPending.current = false;
      setBusy(false);
    }
  };

  const lookup = (rawValue: string) => {
    const input = rawValue.trim();
    setAppointment(null);
    setProof(null);
    if (mode === "CCCD" ? !/^\d{12}$/.test(input) : !input || input.length > 255) {
      setError(mode === "CCCD" ? "CCCD phải gồm đúng 12 chữ số." : "Nhập nội dung mã QR hẹn khám hợp lệ.");
      return;
    }
    const request = { method: mode, value: input };
    void perform(async () => {
      const result = await doctorApi.lookup(request);
      if (initialAppointment?.status === "WAITING" && initialAppointment.id !== result.id) {
        throw new Error("Mã vừa tra cứu thuộc lịch hẹn khác. Mở màn Tiếp nhận để tra cứu người dân này.");
      }
      setAppointment(result);
      setProof(request);
      setValue("");
    });
  };

  const chooseMode = (next: ReceptionMethod) => {
    setMode(next);
    setValue("");
    setAppointment(null);
    setProof(null);
    setError("");
  };

  const confirm = () => {
    if (!proof || !appointment) return;
    void perform(async () => {
      const result = await doctorApi.checkIn(proof, appointment.id);
      setAppointment(result);
      setProof(null);
      onReceived(result);
      if (result.status === "IN_PROGRESS" && result.examCode) {
        setRecordEntry("vitals");
      }
    });
  };

  const submitLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    lookup(value);
  };

  if (recordEntry && appointment?.examCode) {
    return (
      <DoctorPatientRecordsScreen
        appointment={appointment}
        initialView={recordEntry}
        onBack={() => setRecordEntry(null)}
        onCompleteExam={onCompleteExam}
      />
    );
  }

  const received = appointment?.status === "IN_PROGRESS";
  const completed = appointment?.status === "COMPLETED";
  return (
    <section className="doctor-intake-page">
      <div className="doctor-intake-heading">
        <div><h1 className="doctor-page-title">Tiếp nhận người dân</h1>
          <p className="doctor-page-subtitle">{initialAppointment?.status === "WAITING"
            ? `Xác thực lịch ${initialAppointment.id} của ${initialAppointment.fullName}.`
            : "Tra cứu lịch hẹn bằng mã QR hoặc số CCCD."}</p></div>
        {station && <div className="doctor-location-pill"><MapPin size={17} aria-hidden="true" />{station}</div>}
      </div>
      <DoctorWorkflowStepper currentStep={1} completedThrough={received ? 1 : 0} />
      <div className="doctor-intake-grid">
        <section className="doctor-intake-search-card">
          <div className="doctor-intake-card-heading"><h3>Xác định người dân</h3><IdCard size={20} /></div>
          <div className="doctor-intake-mode-tabs" role="tablist" aria-label="Chọn cách tra cứu">
            <button type="button" role="tab" aria-selected={mode === "QR"} className={mode === "QR" ? "is-active" : ""}
              disabled={busy} onClick={() => chooseMode("QR")}><QrCode size={17} /> Quét mã QR</button>
            <button type="button" role="tab" aria-selected={mode === "CCCD"} className={mode === "CCCD" ? "is-active" : ""}
              disabled={busy} onClick={() => chooseMode("CCCD")}><IdCard size={17} /> Nhập CCCD</button>
          </div>
          {mode === "QR" ? (
            <DoctorQrReader onCode={lookup} disabled={busy} />
          ) : (
            <form className="doctor-intake-cccd-form" onSubmit={submitLookup}>
              <label htmlFor="intake-lookup">Số căn cước công dân</label>
              <div className="doctor-intake-cccd-input">
                <Search size={17} />
                <input id="intake-lookup" autoComplete="off" inputMode="numeric"
                  maxLength={12}
                  placeholder="Nhập đủ 12 chữ số CCCD"
                  value={value} disabled={busy} onChange={(event) => {
                    setValue(event.currentTarget.value.replace(/\D/g, ""));
                    setProof(null);
                    setAppointment(null);
                    setError("");
                  }} />
              </div>
              <button type="submit" className="doctor-button doctor-button--primary doctor-intake-main-button"
                disabled={busy}><Search size={17} /> Tra cứu lịch hẹn</button>
            </form>
          )}
        </section>
        <section className="doctor-intake-result-card" aria-live="polite" aria-busy={busy}>
          <div className="doctor-intake-card-heading"><h3>Kết quả tra cứu</h3><UserRound size={20} /></div>
          {busy && <p role="status">Đang xử lý yêu cầu…</p>}
          {error && <div className="doctor-intake-error-state" role="alert"><AlertTriangle size={20} /><p>{error}</p></div>}
          {!appointment && !busy && !error && <div className="doctor-intake-empty-result"><UserRound size={24} /><strong>Chưa có kết quả</strong></div>}
          {appointment && <div className="doctor-intake-result-content">
            <div className="doctor-intake-person-card"><UserRound size={25} /><div><strong>{appointment.fullName}</strong>
              <span>{[appointment.gender, appointment.age == null ? null : `${appointment.age} tuổi`].filter(Boolean).join(" · ")}</span></div>
              <span className="doctor-intake-person-code">{appointment.maskedCccd}</span></div>
            <div className="doctor-intake-appointment-details">
              <div><span>Mã lịch hẹn</span><strong>{appointment.id}</strong></div>
              <div><span>Gói khám</span><strong>{appointment.packageName}</strong></div>
              <div><span>Giờ hẹn</span><strong>{appointment.time} · {appointment.slot}</strong></div>
            </div>
            <div className={`doctor-intake-insurance ${appointment.coverageSource ? "is-valid" : "is-invalid"}`}>
              <ShieldCheck size={18} /><strong>{eligibility(appointment)}</strong>
            </div>
            {(received || completed) && <div className="doctor-reception-notice" role="status"><CheckCircle2 size={17} />
              {completed ? "Lượt khám đã hoàn tất." : `Đã tiếp nhận · Số thứ tự ${appointment.queueNumber ?? "đã cấp"}`}
            </div>}
            {proof && appointment.status === "WAITING" && <button type="button"
              className="doctor-button doctor-button--primary" disabled={busy} onClick={confirm}>Xác nhận tiếp nhận</button>}
            {received && appointment.examCode && <button type="button" className="doctor-button doctor-button--primary"
              disabled={busy} onClick={() => setRecordEntry("profile")}><FileText size={17} /> Mở phiếu khám</button>}
          </div>}
        </section>
      </div>
      <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack} disabled={busy}>
        <ArrowLeft size={17} /> Về lịch khám hôm nay
      </button>
    </section>
  );
}
