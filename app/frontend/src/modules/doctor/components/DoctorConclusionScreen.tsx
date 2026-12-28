import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  PencilLine,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { labResultValue } from "../data/doctorVitalsConfig";
import type { DoctorLabResult } from "../types/doctor";
import type {
  DoctorAppointment,
  DoctorConclusionDraft,
  DoctorRiskLevel,
  DoctorVitalsDraft,
} from "../types/doctor";
import { scrollToFirstError } from "../utils/scrollToError";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper, { type DoctorWorkflowNavigation } from "./DoctorWorkflowStepper";
import "./DoctorConclusionScreen.css";

interface DoctorConclusionScreenProps extends DoctorWorkflowNavigation {
  appointment: DoctorAppointment;
  vitals: DoctorVitalsDraft;
  labResults: DoctorLabResult[];
  draft: DoctorConclusionDraft;
  hasSavedDraft: boolean;
  suggestedRiskLevel: DoctorRiskLevel | null;
  onDraftChange: (draft: DoctorConclusionDraft) => void;
  onBack: () => void;
  onSave: () => Promise<boolean>;
  onSaveDraft: () => Promise<boolean>;
  onViewHealthRecord: () => void;
  onOpenPrescription: () => void;
  onOpenReferral: () => void;
  onFinish: () => void;
}

const RISK_LEVELS: Array<{ value: DoctorRiskLevel; label: string; tone: string }> = [
  { value: 1, label: "Thấp", tone: "low" },
  { value: 2, label: "Trung bình", tone: "moderate" },
  { value: 3, label: "Cao", tone: "high" },
  { value: 4, label: "Rất cao", tone: "very-high" },
];

function formatMeasurement(value: string, unit: string) {
  return value.trim() ? `${value} ${unit}` : "Chưa nhập";
}

export default function DoctorConclusionScreen({
  appointment,
  vitals,
  labResults,
  draft,
  hasSavedDraft,
  completedThrough = 2,
  maxAccessibleStep,
  onStepSelect,
  suggestedRiskLevel,
  onDraftChange,
  onBack,
  onSave,
  onSaveDraft,
  onViewHealthRecord,
  onOpenPrescription,
  onOpenReferral,
  onFinish,
}: DoctorConclusionScreenProps) {
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (errors.length) scrollToFirstError('.doctor-conclusion-form [aria-invalid="true"], .doctor-conclusion-form .doctor-conclusion-error');
  }, [errors]);
  const [saveMessage, setSaveMessage] = useState("");
  const bmi = calculateBmi(vitals);
  const isAdjustingSuggestion = suggestedRiskLevel !== null
    && draft.riskLevel !== null
    && draft.riskLevel !== suggestedRiskLevel;

  const updateDraft = (changes: Partial<DoctorConclusionDraft>) => {
    onDraftChange({ ...draft, ...changes });
    setErrors([]);
    setSaveMessage("");
  };

  const validateConclusion = () => {
    const nextErrors: string[] = [];
    if (draft.riskLevel === null) nextErrors.push("Chọn mức nguy cơ trước khi lưu kết luận.");
    if (!draft.conclusion.trim()) nextErrors.push("Nhập kết luận khám trước khi lưu.");

    setErrors(nextErrors);
    if (nextErrors.length) {
      setSaveMessage("");
      return false;
    }
    return true;
  };

  const saveDraft = async () => {
    if (await onSaveDraft()) setSaveMessage("Đã lưu nháp kết luận.");
  };

  const saveConclusion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateConclusion()) return;
    if (await onSave()) setSaveMessage("Đã lưu mức nguy cơ và kết luận vào phiếu khám.");
  };

  const proceedAfterSaving = async (next: () => void) => {
    if (validateConclusion() && await onSave()) next();
  };

  const hasRiskError = errors.some((error) => error.toLocaleLowerCase("vi-VN").includes("mức nguy cơ"));
  const conclusionError = errors.find((error) => error.toLocaleLowerCase("vi-VN").includes("kết luận"));

  return (
    <section className="doctor-conclusion-screen">
      <header className="doctor-conclusion-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 3 · ĐÁNH GIÁ</span>
          <h2 className="doctor-page-title">Đánh giá nguy cơ và kết luận</h2>
          <p className="doctor-page-subtitle">Bác sĩ xem dữ liệu khám, xác nhận mức nguy cơ và ghi kết luận.</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={3} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />
      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      <div className="doctor-conclusion-grid">
        <form className="doctor-conclusion-form" onSubmit={saveConclusion} noValidate>
          <section className="doctor-conclusion-panel">
            <div className="doctor-conclusion-panel-heading">
              <div>
                <span className="doctor-section-eyebrow">BÁC SĨ XÁC NHẬN</span>
                <h3>Mức độ nguy cơ</h3>
                <p>Chọn mức phù hợp với đánh giá chuyên môn.</p>
              </div>
              <span className="doctor-conclusion-panel-icon"><ShieldAlert size={20} /></span>
            </div>

            {suggestedRiskLevel === null ? (
              <div className="doctor-conclusion-no-suggestion" role="status">
                <AlertTriangle size={17} />
                <span>Chưa có ngưỡng cấu hình để đưa ra gợi ý tự động. Bác sĩ cần tự đánh giá các chỉ số đã ghi nhận.</span>
              </div>
            ) : (
              <div className="doctor-conclusion-suggestion-chip">
                <span>Hệ thống gợi ý</span>
                <strong>Mức {suggestedRiskLevel} · {RISK_LEVELS[suggestedRiskLevel - 1].label}</strong>
              </div>
            )}

            <div className="doctor-conclusion-risk-options" role="radiogroup" aria-label="Chọn mức độ nguy cơ">
              {RISK_LEVELS.map(({ value, label, tone }) => (
                <button
                  className={`doctor-conclusion-risk-option is-${tone}${draft.riskLevel === value ? " is-selected" : ""}${suggestedRiskLevel === value ? " is-suggested" : ""}`}
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={draft.riskLevel === value}
                  onClick={() => updateDraft({ riskLevel: value })}
                >
                  <span className="doctor-conclusion-risk-number">{value}</span>
                  <span>{label}</span>
                  {suggestedRiskLevel === value && <small>Gợi ý</small>}
                </button>
              ))}
            </div>

            {isAdjustingSuggestion && (
              <label className="doctor-conclusion-field">
                <span>Lý do điều chỉnh mức nguy cơ <small>(không bắt buộc)</small></span>
                <textarea
                  rows={3}
                  value={draft.adjustmentReason}
                  onChange={(event) => updateDraft({ adjustmentReason: event.target.value })}
                  placeholder="Ghi thêm căn cứ chuyên môn nếu cần"
                />
              </label>
            )}
            {hasRiskError && <p className="doctor-conclusion-error">{errors.find((error) => error.toLocaleLowerCase("vi-VN").includes("mức nguy cơ"))}</p>}

            <p className="doctor-conclusion-clinical-note">Gợi ý hệ thống chỉ mang tính tham khảo; mức nguy cơ cuối cùng do bác sĩ xác nhận.</p>
          </section>

          <section className="doctor-conclusion-panel">
            <div className="doctor-conclusion-panel-heading">
              <div>
                <span className="doctor-section-eyebrow">GHI NHẬN CHUYÊN MÔN</span>
                <h3>Kết luận khám</h3>
                <p>Tóm tắt tình trạng và hướng xử trí tại lần khám này.</p>
              </div>
              <span className="doctor-conclusion-panel-icon is-blue"><FileText size={20} /></span>
            </div>
            <label className="doctor-conclusion-field">
              <span>Kết luận <small>Bắt buộc</small></span>
              <textarea
                rows={5}
                maxLength={1000}
                value={draft.conclusion}
                onChange={(event) => updateDraft({ conclusion: event.target.value })}
                placeholder="Nhập kết luận khám..."
                aria-invalid={Boolean(conclusionError)}
              />
              <small className="doctor-conclusion-character-count">{draft.conclusion.length}/1000 ký tự</small>
            </label>
            {conclusionError && <p className="doctor-conclusion-error">{conclusionError}</p>}
          </section>

          {saveMessage && <div className="doctor-conclusion-save-message" role="status"><CheckCircle2 size={17} />{saveMessage}</div>}
          {hasSavedDraft && <p className="doctor-conclusion-clinical-note">Bản nháp đang chờ xác nhận.</p>}

          <footer className="doctor-conclusion-actions">
            <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại sinh hiệu</button>
            <div>
              <button type="button" className="doctor-button doctor-button--secondary" onClick={saveDraft}>Lưu nháp</button>
              <button type="submit" className="doctor-button doctor-button--primary"><ClipboardCheck size={16} /> Lưu kết luận</button>
              <button type="button" className="doctor-button doctor-button--secondary" onClick={() => void proceedAfterSaving(onOpenPrescription)}><PencilLine size={16} /> Kê đơn BHYT</button>
              <button type="button" className="doctor-button doctor-button--secondary" onClick={() => void proceedAfterSaving(onOpenReferral)}><FileText size={16} /> Lập chuyển tuyến</button>
              <button type="button" className="doctor-button doctor-button--secondary" onClick={() => void proceedAfterSaving(onFinish)}>Rà soát hoàn tất</button>
            </div>
          </footer>
        </form>

        <aside className="doctor-conclusion-evidence">
          <div className="doctor-conclusion-panel-heading">
            <div>
              <span className="doctor-section-eyebrow">DỮ LIỆU BƯỚC SINH HIỆU</span>
              <h3>Căn cứ đánh giá</h3>
              <p>Rà soát số đo và kết quả cận lâm sàng trước khi xác nhận.</p>
            </div>
            <button type="button" className="doctor-conclusion-edit-button" onClick={onBack}><PencilLine size={15} /> Sửa số đo</button>
          </div>

          <div className="doctor-conclusion-evidence-grid">
            <div><span>Chiều cao</span><strong>{formatMeasurement(vitals.heightCm, "cm")}</strong></div>
            <div><span>Cân nặng</span><strong>{formatMeasurement(vitals.weightKg, "kg")}</strong></div>
            <div><span>Vòng bụng</span><strong>{formatMeasurement(vitals.waistCm, "cm")}</strong></div>
            <div><span>Huyết áp</span><strong>{vitals.systolic && vitals.diastolic ? `${vitals.systolic}/${vitals.diastolic} mmHg` : "Chưa nhập"}</strong></div>
            <div><span>Mạch</span><strong>{formatMeasurement(vitals.pulse, "lần/phút")}</strong></div>
            <div><span>Nhiệt độ</span><strong>{formatMeasurement(vitals.temperatureC, "°C")}</strong></div>
            <div><span>BMI tự tính</span><strong>{bmi ? `${bmi.toFixed(1)} kg/m²` : "Chưa đủ dữ liệu"}</strong></div>
          </div>

          <div className="doctor-conclusion-lab-results">
            <strong>Kết quả cận lâm sàng</strong>
            {labResults.length ? (
              labResults.map((item, index) => (
                <div key={index}><span>{item.name ?? "Kết quả"}</span><b>{labResultValue(item)}</b></div>
              ))
            ) : (
              <p>Chưa có kết quả được nhập.</p>
            )}
          </div>
        </aside>
      </div>

    </section>
  );
}
