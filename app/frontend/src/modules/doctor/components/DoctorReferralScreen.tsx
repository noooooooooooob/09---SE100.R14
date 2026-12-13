import {
  Activity,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Send,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useState } from "react";
import {
  DOCTOR_REFERRAL_CODE,
  DOCTOR_REFERRAL_DEFAULT_FACILITY,
  DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS,
} from "../data/doctorReferralMockData";
import { DOCTOR_VITALS_LAB_ITEMS } from "../data/doctorVitalsMockData";
import type {
  DoctorAppointment,
  DoctorConclusionDraft,
  DoctorReferralDraft,
  DoctorVitalsDraft,
} from "../types/doctor";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorReferralScreen.css";

interface DoctorReferralScreenProps {
  appointment: DoctorAppointment;
  vitals: DoctorVitalsDraft;
  conclusion: DoctorConclusionDraft;
  draft: DoctorReferralDraft;
  sent: boolean;
  onDraftChange: (draft: DoctorReferralDraft) => void;
  onBack: () => void;
  onViewHealthRecord: () => void;
  onSend: () => void;
  onCompleteExam: () => void;
}

function buildClinicalMeasurements(vitals: DoctorVitalsDraft) {
  const measurements = [
    vitals.systolic && vitals.diastolic ? `Huyết áp ${vitals.systolic}/${vitals.diastolic} mmHg` : "",
    vitals.pulse ? `Mạch ${vitals.pulse} lần/phút` : "",
    vitals.temperatureC ? `Nhiệt độ ${vitals.temperatureC}°C` : "",
    calculateBmi(vitals) ? `BMI ${calculateBmi(vitals)?.toFixed(1)}` : "",
    vitals.waistCm ? `Vòng bụng ${vitals.waistCm} cm` : "",
  ].filter(Boolean);

  const labResults = DOCTOR_VITALS_LAB_ITEMS.flatMap(({ id, label, unit }) => {
    const value = vitals.labResults[id]?.trim();
    return value ? [`${label}: ${value}${unit === "Kết quả" ? "" : ` ${unit}`}`] : [];
  });

  return [...measurements, ...labResults];
}

function DraftForm({
  appointment,
  draft,
  vitals,
  conclusion,
  onDraftChange,
  onBack,
  onSend,
}: Omit<DoctorReferralScreenProps, "sent" | "onCompleteExam" | "onViewHealthRecord">) {
  const [errors, setErrors] = useState<string[]>([]);
  const [saveMessage, setSaveMessage] = useState("");
  const measurements = buildClinicalMeasurements(vitals);

  const updateDraft = (changes: Partial<DoctorReferralDraft>) => {
    onDraftChange({ ...draft, ...changes });
    setErrors([]);
    setSaveMessage("");
  };

  const saveDraft = () => {
    setSaveMessage("Bản nháp chuyển tuyến đã được lưu trong phiên làm việc này.");
  };

  const sendReferral = () => {
    const nextErrors = [
      !draft.receivingFacility.trim() && "Chọn hoặc nhập bệnh viện nhận chuyển tuyến.",
      !draft.referralReason.trim() && "Nhập lý do chuyển tuyến.",
    ].filter((message): message is string => Boolean(message));

    if (nextErrors.length) {
      setErrors(nextErrors);
      setSaveMessage("");
      return;
    }

    setErrors([]);
    onSend();
  };

  return (
    <>
      <div className="doctor-referral-grid">
        <div className="doctor-referral-main-column">
          <section className="doctor-referral-panel">
            <div className="doctor-referral-panel-heading">
              <span className="doctor-referral-icon"><Building2 size={20} /></span>
              <div><span className="doctor-section-eyebrow">NƠI TIẾP NHẬN</span><h3>Thông tin chuyển tuyến</h3><p>Chọn cơ sở y tế phù hợp để tiếp tục điều trị.</p></div>
            </div>

            <label className="doctor-referral-field">
              <span>Bệnh viện nhận chuyển tuyến <small>Bắt buộc</small></span>
              <input
                list="doctor-referral-facilities"
                value={draft.receivingFacility}
                onChange={(event) => updateDraft({ receivingFacility: event.target.value })}
                placeholder="Nhập tên bệnh viện"
                aria-invalid={errors.some((error) => error.includes("bệnh viện"))}
              />
              <datalist id="doctor-referral-facilities"><option value={DOCTOR_REFERRAL_DEFAULT_FACILITY} /></datalist>
            </label>

            <label className="doctor-referral-field">
              <span>Lý do chuyển tuyến <small>Bắt buộc</small></span>
              <textarea
                rows={3}
                maxLength={1000}
                value={draft.referralReason}
                onChange={(event) => updateDraft({ referralReason: event.target.value })}
                placeholder="Nêu lý do và mục tiêu cần cơ sở tuyến trên hỗ trợ..."
                aria-invalid={errors.some((error) => error.includes("Lý do"))}
              />
            </label>
          </section>

          <section className="doctor-referral-panel">
            <div className="doctor-referral-panel-heading">
              <span className="doctor-referral-icon is-blue"><FileText size={20} /></span>
              <div><span className="doctor-section-eyebrow">TÓM TẮT CHUYÊN MÔN</span><h3>Thông tin gửi kèm</h3><p>Ghi rõ bệnh sử và diễn biến để nơi nhận tiếp tục xử trí.</p></div>
            </div>
            <label className="doctor-referral-field">
              <span>Tóm tắt bệnh sử</span>
              <textarea rows={3} maxLength={1500} value={draft.medicalHistory} onChange={(event) => updateDraft({ medicalHistory: event.target.value })} placeholder="Tiền sử liên quan, bệnh đang điều trị, thuốc đang dùng..." />
            </label>
            <label className="doctor-referral-field">
              <span>Diễn biến lâm sàng và xử trí</span>
              <textarea rows={4} maxLength={2000} value={draft.clinicalProgress} onChange={(event) => updateDraft({ clinicalProgress: event.target.value })} placeholder="Triệu chứng, kết quả thăm khám và xử trí đã thực hiện..." />
            </label>
            <div className="doctor-referral-measurements">
              <div className="doctor-referral-measurements-heading"><Activity size={17} aria-hidden="true" /><strong>Sinh hiệu và cận lâm sàng đã ghi nhận</strong></div>
              {measurements.length ? <ul>{measurements.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Chưa có số đo hoặc kết quả cận lâm sàng trong phiên khám này.</p>}
            </div>
          </section>
        </div>

        <aside className="doctor-referral-side-column">
          <section className="doctor-referral-panel doctor-referral-meta-panel">
            <span className="doctor-section-eyebrow">THỜI HẠN HỒ SƠ</span>
            <h3>Thông tin hồ sơ</h3>
            <div className="doctor-referral-meta-row"><span><CalendarClock size={16} /> Thời hạn</span><strong>{DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS} ngày làm việc</strong></div>
            <div className="doctor-referral-meta-row"><span><ClipboardList size={16} /> Trạng thái</span><strong className="doctor-referral-draft-status">Đang soạn</strong></div>
            <p>Thời hạn được tính từ thời điểm hồ sơ được gửi đi.</p>
          </section>

          <section className="doctor-referral-panel doctor-referral-summary-panel">
            <span className="doctor-section-eyebrow">TÓM TẮT LẦN KHÁM</span>
            <h3><Stethoscope size={18} /> Kết luận hiện tại</h3>
            <div className="doctor-referral-summary-row"><span>Gói khám</span><strong>{appointment.packageName}</strong></div>
            <div className="doctor-referral-summary-row"><span>Kết luận</span><strong>{conclusion.conclusion.trim() || "Chưa ghi kết luận"}</strong></div>
            <div className="doctor-referral-summary-row"><span>Mức nguy cơ</span><strong>{conclusion.riskLevel === null ? "Chưa xác nhận" : `Mức ${conclusion.riskLevel}`}</strong></div>
          </section>
        </aside>
      </div>

      {errors.length > 0 && <div className="doctor-referral-errors" role="alert">{errors.map((error) => <span key={error}>{error}</span>)}</div>}
      {saveMessage && <div className="doctor-referral-save-message" role="status"><CheckCircle2 size={17} />{saveMessage}</div>}

      <footer className="doctor-referral-actions">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại kết luận</button>
        <div>
          <button type="button" className="doctor-button doctor-button--secondary" onClick={saveDraft}>Lưu nháp</button>
          <button type="button" className="doctor-button doctor-button--primary" onClick={sendReferral}><Send size={16} /> Gửi hồ sơ chuyển tuyến</button>
        </div>
      </footer>
    </>
  );
}

function ReferralSent({
  appointment,
  draft,
  onBack,
  onCompleteExam,
}: {
  appointment: DoctorAppointment;
  draft: DoctorReferralDraft;
  onBack: () => void;
  onCompleteExam: () => void;
}) {
  return (
    <>
      <section className="doctor-referral-result-card" aria-live="polite">
        <span className="doctor-referral-result-icon"><CheckCircle2 size={32} /></span>
        <span className="doctor-section-eyebrow">HOÀN TẤT HỒ SƠ CHUYỂN TUYẾN</span>
        <h3>Hồ sơ đã được gửi</h3>
        <p>Hồ sơ của <strong>{appointment.fullName}</strong> đã sẵn sàng chuyển đến {draft.receivingFacility || DOCTOR_REFERRAL_DEFAULT_FACILITY}.</p>

        <div className="doctor-referral-result-details">
          <div><span>Mã hồ sơ</span><strong>{DOCTOR_REFERRAL_CODE}</strong></div>
          <div><span>Cơ sở tiếp nhận</span><strong>{draft.receivingFacility || DOCTOR_REFERRAL_DEFAULT_FACILITY}</strong></div>
          <div><span>Thời hạn hồ sơ</span><strong>{DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS} ngày làm việc kể từ khi gửi</strong></div>
          <div><span>Phản hồi bệnh viện</span><strong className="doctor-referral-accepted"><ShieldCheck size={16} /> Bệnh viện đã tiếp nhận</strong></div>
        </div>
      </section>

      <footer className="doctor-referral-actions doctor-referral-result-actions">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại kết luận</button>
        <button type="button" className="doctor-button doctor-button--primary" onClick={onCompleteExam}><CheckCircle2 size={17} /> Hoàn tất lượt khám</button>
      </footer>
    </>
  );
}

export default function DoctorReferralScreen(props: DoctorReferralScreenProps) {
  const { appointment, draft, sent, onDraftChange, onBack, onViewHealthRecord, onSend, onCompleteExam } = props;

  return (
    <section className="doctor-referral-screen">
      <header className="doctor-referral-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 4 · ĐIỀU TRỊ VÀ CHUYỂN TUYẾN</span>
          <h2 className="doctor-page-title">{sent ? "Chuyển tuyến thành công" : "Lập hồ sơ chuyển tuyến"}</h2>
          <p className="doctor-page-subtitle">{sent ? "Kiểm tra thông tin hồ sơ và kết thúc lượt khám." : "Tổng hợp lý do, bệnh sử và diễn biến để chuyển người dân đến cơ sở phù hợp."}</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={4} completedThrough={3} />
      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      {sent ? (
        <ReferralSent appointment={appointment} draft={draft} onBack={onBack} onCompleteExam={onCompleteExam} />
      ) : (
        <DraftForm
          appointment={appointment}
          draft={draft}
          vitals={props.vitals}
          conclusion={props.conclusion}
          onDraftChange={onDraftChange}
          onBack={onBack}
          onSend={onSend}
        />
      )}
    </section>
  );
}
