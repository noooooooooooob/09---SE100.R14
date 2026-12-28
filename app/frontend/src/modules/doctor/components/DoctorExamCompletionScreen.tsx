import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HeartPulse,
  Pill,
  Send,
} from "lucide-react";
import { useEffect, useState } from "react";
import { scrollToFirstError } from "../utils/scrollToError";
import { formatReferralDate, REFERRAL_STATUS_LABELS } from "../data/doctorReferralsData";
import { DOCTOR_VITALS_LAB_ITEMS } from "../data/doctorVitalsConfig";
import type {
  DoctorAppointment,
  DoctorConclusionDraft,
  DoctorExamCompletionDraft,
  DoctorPrescriptionDraft,
  DoctorVitalsDraft,
} from "../types/doctor";
import type { DoctorReferral } from "../services/doctorApi";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorExamCompletionScreen.css";

interface DoctorExamCompletionScreenProps {
  appointment: DoctorAppointment;
  vitals: DoctorVitalsDraft;
  conclusion: DoctorConclusionDraft;
  prescription: DoctorPrescriptionDraft;
  prescriptionConfirmed: boolean;
  referral: DoctorReferral | null;
  draft: DoctorExamCompletionDraft;
  completedThrough?: number;
  maxAccessibleStep?: number;
  onStepSelect?: (step: number) => void;
  onDraftChange: (draft: DoctorExamCompletionDraft) => void;
  onViewHealthRecord: () => void;
  onBack: () => void;
  onFinish: () => void;
}

function getRecordedVitals(vitals: DoctorVitalsDraft) {
  const bmi = calculateBmi(vitals);
  const measurements = [
    { label: "Huyết áp", value: vitals.systolic && vitals.diastolic ? `${vitals.systolic}/${vitals.diastolic} mmHg` : "Chưa nhập" },
    { label: "Chiều cao", value: vitals.heightCm ? `${vitals.heightCm} cm` : "Chưa nhập" },
    { label: "Cân nặng", value: vitals.weightKg ? `${vitals.weightKg} kg` : "Chưa nhập" },
    { label: "BMI", value: bmi ? `${bmi.toFixed(1)} kg/m²` : "Chưa đủ dữ liệu" },
    { label: "Vòng bụng", value: vitals.waistCm ? `${vitals.waistCm} cm` : "Chưa nhập" },
    { label: "Mạch", value: vitals.pulse ? `${vitals.pulse} lần/phút` : "Chưa nhập" },
    { label: "Nhiệt độ", value: vitals.temperatureC ? `${vitals.temperatureC}°C` : "Chưa nhập" },
  ];
  const labs = DOCTOR_VITALS_LAB_ITEMS.flatMap(({ id, label, unit }) => {
    const value = vitals.labResults[id]?.trim();
    return value ? [{ label, value: `${value}${unit === "Kết quả" ? "" : ` ${unit}`}` }] : [];
  });
  const hasValues = [
    vitals.heightCm,
    vitals.weightKg,
    vitals.waistCm,
    vitals.systolic,
    vitals.diastolic,
    vitals.pulse,
    vitals.temperatureC,
    ...Object.values(vitals.labResults),
  ].some((value) => value.trim());

  return { measurements, labs, hasValues };
}

function ChecklistItem({
  label,
  detail,
  complete,
}: {
  label: string;
  detail: string;
  complete: boolean;
}) {
  return (
    <div className={`doctor-completion-check-item${complete ? " is-complete" : " is-pending"}`}>
      <span className="doctor-completion-check-icon">{complete ? <Check size={17} strokeWidth={3} /> : <AlertCircle size={17} />}</span>
      <div><strong>{label}</strong><span>{detail}</span></div>
    </div>
  );
}

function normalizeTime24h(raw: string): string | null {
  const cleaned = raw.trim();
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(cleaned) ?? /^(\d{2})(\d{2})$/.exec(cleaned);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function formatTimeInput(nextRaw: string, previous: string): string {
  const cleaned = nextRaw.replace(/[^\d:]/g, "");
  const parts = cleaned.split(":");
  const singleColon = parts.length > 1 ? `${parts[0].slice(0, 2)}:${parts.slice(1).join("").slice(0, 2)}` : parts[0].slice(0, 4);
  if (!singleColon.includes(":") && singleColon.length > 2 && nextRaw.length > previous.length) {
    return `${singleColon.slice(0, 2)}:${singleColon.slice(2, 4)}`;
  }
  return singleColon.slice(0, 5);
}

export default function DoctorExamCompletionScreen({
  appointment,
  vitals,
  conclusion,
  prescription,
  prescriptionConfirmed,
  referral,
  draft,
  completedThrough = 4,
  maxAccessibleStep,
  onStepSelect,
  onDraftChange,
  onViewHealthRecord,
  onBack,
  onFinish,
}: DoctorExamCompletionScreenProps) {
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (errors.length) scrollToFirstError(".doctor-completion-errors");
  }, [errors]);
  const { measurements, labs, hasValues } = getRecordedVitals(vitals);
  const hasConclusion = conclusion.riskLevel !== null && Boolean(conclusion.conclusion.trim());
  const normalizedFollowUpTime = normalizeTime24h(draft.followUpTime);
  const adviceComplete = Boolean(draft.advice.trim())
    && (!draft.followUpScheduled || Boolean(draft.followUpDate && normalizedFollowUpTime));
  const prescriptionComplete = prescriptionConfirmed || draft.noPrescription;
  const referralComplete = Boolean(referral) || draft.noReferral;

  const updateDraft = (changes: Partial<DoctorExamCompletionDraft>) => {
    onDraftChange({ ...draft, ...changes });
    setErrors([]);
  };

  const finishExam = () => {
    const nextErrors: string[] = [];
    if (!hasValues) nextErrors.push("Chưa ghi nhận sinh hiệu hoặc kết quả cận lâm sàng.");
    if (!hasConclusion) nextErrors.push("Cần xác nhận mức nguy cơ và kết luận khám.");
    if (!draft.advice.trim()) nextErrors.push("Nhập nội dung tư vấn trước khi hoàn tất.");
    if (draft.followUpScheduled && (!draft.followUpDate || !draft.followUpTime.trim())) {
      nextErrors.push("Chọn ngày và nhập khung giờ tái khám, hoặc bỏ chọn lịch tái khám.");
    } else if (draft.followUpScheduled && !normalizedFollowUpTime) {
      nextErrors.push("Khung giờ tái khám phải đúng định dạng 24 giờ (HH:mm, ví dụ 08:30 hoặc 14:30).");
    }
    if (!prescriptionComplete) nextErrors.push("Xác nhận kê đơn hoặc chọn không kê đơn.");
    if (!referralComplete) nextErrors.push("Xác nhận chuyển tuyến hoặc chọn không lập hồ sơ chuyển tuyến.");
    if (!draft.confirmed) nextErrors.push("Xác nhận đã kiểm tra thông tin lần khám.");

    setErrors(nextErrors);
    if (!nextErrors.length) onFinish();
  };

  return (
    <section className="doctor-completion-screen">
      <header className="doctor-completion-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 5 · KẾT THÚC LƯỢT KHÁM</span>
          <h2 className="doctor-page-title">Hoàn tất khám</h2>
          <p className="doctor-page-subtitle">Rà soát kết quả, ghi tư vấn và xác nhận hồ sơ trước khi kết thúc.</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={5} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />
      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      <div className="doctor-completion-grid">
        <div className="doctor-completion-main">
          <section className="doctor-completion-panel">
            <div className="doctor-completion-panel-heading"><span className="doctor-completion-panel-icon"><HeartPulse size={20} /></span><div><span className="doctor-section-eyebrow">KẾT QUẢ LẦN KHÁM</span><h3>Sinh hiệu và cận lâm sàng</h3></div></div>
            <div className="doctor-completion-vitals-grid">
              {measurements.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}
            </div>
            {labs.length > 0 && <div className="doctor-completion-labs"><h4>Kết quả cận lâm sàng</h4>{labs.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}</div>}
          </section>

          <section className="doctor-completion-panel">
            <div className="doctor-completion-panel-heading"><span className="doctor-completion-panel-icon is-blue"><FileText size={20} /></span><div><span className="doctor-section-eyebrow">ĐÁNH GIÁ CHUYÊN MÔN</span><h3>Nguy cơ và kết luận</h3></div></div>
            <div className="doctor-completion-detail-row"><span>Mức độ nguy cơ</span><strong>{conclusion.riskLevel === null ? "Chưa xác nhận" : `Mức ${conclusion.riskLevel} · ${["Thấp", "Trung bình", "Cao", "Rất cao"][conclusion.riskLevel - 1]}`}</strong></div>
            <div className="doctor-completion-conclusion"><span>Kết luận khám</span><p>{conclusion.conclusion.trim() || "Chưa có kết luận."}</p></div>
          </section>

          <section className="doctor-completion-panel">
            <div className="doctor-completion-panel-heading"><span className="doctor-completion-panel-icon is-green"><CalendarDays size={20} /></span><div><span className="doctor-section-eyebrow">TƯ VẤN VÀ THEO DÕI</span><h3>Tư vấn và lịch tái khám</h3></div></div>
            <label className="doctor-completion-field">
              <span>Tư vấn dinh dưỡng, lối sống <small>Bắt buộc</small></span>
              <textarea rows={3} maxLength={1500} value={draft.advice} onChange={(event) => updateDraft({ advice: event.target.value })} placeholder="Ghi nội dung tư vấn cho người dân..." aria-invalid={errors.some((error) => error.includes("tư vấn"))} />
            </label>
            <label className="doctor-completion-toggle"><input type="checkbox" checked={draft.followUpScheduled} onChange={(event) => updateDraft({ followUpScheduled: event.target.checked })} /><span>Đặt lịch tái khám</span></label>
            {draft.followUpScheduled ? (
              <div className="doctor-completion-followup-fields">
                <label><span>Ngày tái khám</span><input type="date" value={draft.followUpDate} onChange={(event) => updateDraft({ followUpDate: event.target.value })} /></label>
                <label>
                  <span>Khung giờ (24 giờ)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="VD: 08:30 hoặc 14:30"
                    value={draft.followUpTime}
                    onChange={(event) => updateDraft({ followUpTime: formatTimeInput(event.target.value, draft.followUpTime) })}
                    onBlur={() => {
                      const normalized = normalizeTime24h(draft.followUpTime);
                      if (normalized && normalized !== draft.followUpTime) {
                        updateDraft({ followUpTime: normalized });
                      }
                    }}
                  />
                </label>
              </div>
            ) : <p className="doctor-completion-followup-note">Không đặt lịch tái khám cho lần này.</p>}
          </section>

          <div className="doctor-completion-optional-grid">
            <section className="doctor-completion-panel doctor-completion-summary-panel">
              <div className="doctor-completion-panel-heading"><span className="doctor-completion-panel-icon is-purple"><Pill size={19} /></span><div><span className="doctor-section-eyebrow">ĐIỀU TRỊ</span><h3>Đơn thuốc BHYT</h3></div></div>
              {prescriptionConfirmed ? (
                <>
                  {prescription.items.map((item) => <div className="doctor-completion-medication" key={item.id}><strong>{item.medicineName}</strong><span>{item.dosage} · {item.usage} · {item.days} ngày · {item.quantity} {item.unit.toLowerCase()}</span></div>)}
                  {prescription.instructions.trim() && <p className="doctor-completion-instructions"><strong>Lời dặn:</strong> {prescription.instructions}</p>}
                </>
              ) : <label className="doctor-completion-toggle"><input type="checkbox" checked={draft.noPrescription} onChange={(event) => updateDraft({ noPrescription: event.target.checked })} /><span>Không kê đơn thuốc trong lượt khám này</span></label>}
            </section>

            <section className="doctor-completion-panel doctor-completion-summary-panel">
              <div className="doctor-completion-panel-heading"><span className="doctor-completion-panel-icon is-teal"><Send size={19} /></span><div><span className="doctor-section-eyebrow">CHUYỂN TUYẾN</span><h3>Hồ sơ chuyển tuyến</h3></div></div>
              {referral ? (
                <>
                  <div className="doctor-completion-detail-row"><span>Trạng thái</span><strong>{REFERRAL_STATUS_LABELS[referral.sendStatus]}</strong></div>
                  <div className="doctor-completion-detail-row"><span>Bệnh viện</span><strong>{referral.receivingFacility}</strong></div>
                  <p className="doctor-completion-followup-note">Hạn hiệu lực {formatReferralDate(referral.validUntil)}.</p>
                </>
              ) : <label className="doctor-completion-toggle"><input type="checkbox" checked={draft.noReferral} onChange={(event) => updateDraft({ noReferral: event.target.checked })} /><span>Không lập hồ sơ chuyển tuyến</span></label>}
            </section>
          </div>
        </div>

        <aside className="doctor-completion-checklist">
          <div className="doctor-completion-checklist-heading"><span className="doctor-completion-panel-icon is-blue"><ClipboardCheck size={20} /></span><div><span className="doctor-section-eyebrow">RÀ SOÁT HỒ SƠ</span><h3>Kiểm tra trước khi hoàn tất</h3></div></div>
          <div className="doctor-completion-checklist-items">
            <ChecklistItem label="Sinh hiệu và cận lâm sàng" detail={hasValues ? "Đã ghi nhận" : "Chưa ghi nhận"} complete={hasValues} />
            <ChecklistItem label="Mức nguy cơ và kết luận" detail={hasConclusion ? "Đã xác nhận" : "Chưa hoàn tất"} complete={hasConclusion} />
            <ChecklistItem label="Tư vấn và tái khám" detail={adviceComplete ? (draft.followUpScheduled ? "Đã có tư vấn và lịch hẹn" : "Đã ghi tư vấn") : "Cần bổ sung"} complete={adviceComplete} />
            <ChecklistItem label="Đơn thuốc" detail={prescriptionConfirmed ? "Đã lập đơn" : draft.noPrescription ? "Không kê đơn" : "Cần xác nhận"} complete={prescriptionComplete} />
            <ChecklistItem label="Chuyển tuyến" detail={referral ? "Đã lập hồ sơ" : draft.noReferral ? "Không chuyển tuyến" : "Cần xác nhận"} complete={referralComplete} />
          </div>

          <label className="doctor-completion-confirm"><input type="checkbox" checked={draft.confirmed} onChange={(event) => updateDraft({ confirmed: event.target.checked })} /><span>Tôi xác nhận đã kiểm tra thông tin lần khám.</span></label>
          {errors.length > 0 && <div className="doctor-completion-errors" role="alert"><strong>Chưa thể hoàn tất lượt khám</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
        </aside>
      </div>

      <footer className="doctor-completion-actions">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại bước trước</button>
        <button type="button" className="doctor-button doctor-button--primary" onClick={finishExam}><CheckCircle2 size={17} /> Hoàn tất lượt khám</button>
      </footer>
    </section>
  );
}
