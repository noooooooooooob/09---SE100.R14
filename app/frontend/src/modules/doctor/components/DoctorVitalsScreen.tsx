import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  HeartPulse,
  Ruler,
  Save,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { DOCTOR_VITALS_LAB_ITEMS } from "../data/doctorVitalsConfig";
import type { DoctorAppointment, DoctorVitalsDraft } from "../types/doctor";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorVitalsScreen.css";

interface DoctorVitalsScreenProps {
  appointment: DoctorAppointment;
  draft: DoctorVitalsDraft;
  onDraftChange: (draft: DoctorVitalsDraft) => void;
  onBack: () => void;
  onViewHealthRecord: () => void;
  onSave: () => Promise<boolean>;
  onContinue: () => void;
}

type MeasurementKey = Exclude<keyof DoctorVitalsDraft, "labResults">;

const MEASUREMENTS: Array<{
  key: MeasurementKey;
  label: string;
  unit: string;
  placeholder: string;
  icon: typeof Ruler;
  step?: string;
}> = [
  { key: "heightCm", label: "Chiều cao", unit: "cm", placeholder: "Ví dụ: 165", icon: Ruler, step: "0.1" },
  { key: "weightKg", label: "Cân nặng", unit: "kg", placeholder: "Ví dụ: 60", icon: Scale, step: "0.1" },
  { key: "waistCm", label: "Vòng bụng", unit: "cm", placeholder: "Nhập số đo", icon: Activity, step: "0.1" },
  { key: "pulse", label: "Mạch", unit: "lần/phút", placeholder: "Nhập nhịp mạch", icon: HeartPulse, step: "1" },
  { key: "temperatureC", label: "Nhiệt độ", unit: "°C", placeholder: "Ví dụ: 36.5", icon: Activity, step: "0.1" },
];

export default function DoctorVitalsScreen({
  appointment,
  draft,
  onDraftChange,
  onBack,
  onViewHealthRecord,
  onSave,
  onContinue,
}: DoctorVitalsScreenProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveMessage, setSaveMessage] = useState("");
  const bmi = calculateBmi(draft);

  const setMeasurement = (key: MeasurementKey, value: string) => {
    onDraftChange({ ...draft, [key]: value });
    setErrors((current) => ({ ...current, [key]: "" }));
    setSaveMessage("");
  };

  const setLabResult = (id: string, value: string) => {
    onDraftChange({ ...draft, labResults: { ...draft.labResults, [id]: value } });
    setErrors((current) => ({ ...current, [`lab-${id}`]: "" }));
    setSaveMessage("");
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const numericFields: MeasurementKey[] = ["heightCm", "weightKg", "waistCm", "systolic", "diastolic", "pulse", "temperatureC"];
    numericFields.forEach((key) => {
      const raw = draft[key];
      if (!raw.trim()) return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0) nextErrors[key] = "Nhập số lớn hơn 0.";
    });
    if (Boolean(draft.systolic.trim()) !== Boolean(draft.diastolic.trim())) {
      nextErrors.systolic = "Nhập đủ huyết áp tâm thu và tâm trương.";
      nextErrors.diastolic = "Nhập đủ huyết áp tâm thu và tâm trương.";
    }
    DOCTOR_VITALS_LAB_ITEMS.filter((item) => item.id !== "ecg").forEach((item) => {
      const raw = draft.labResults[item.id] ?? "";
      if (!raw.trim()) return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) nextErrors[`lab-${item.id}`] = "Nhập kết quả số hợp lệ.";
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const saveDraft = async () => {
    if (!validate()) return;
    if (await onSave()) setSaveMessage("Đã lưu sinh hiệu vào phiếu khám.");
  };

  const saveVitals = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    const hasAnyValue = [
      draft.heightCm,
      draft.weightKg,
      draft.waistCm,
      draft.systolic,
      draft.diastolic,
      draft.pulse,
      draft.temperatureC,
      ...Object.values(draft.labResults),
    ].some((value) => value.trim());
    if (!hasAnyValue) {
      setSaveMessage("Nhập ít nhất một chỉ số trước khi lưu.");
      return;
    }
    if (await onSave()) onContinue();
  };

  return (
    <section className="doctor-vitals-screen">
      <header className="doctor-vitals-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 2 · SINH HIỆU</span>
          <h2 className="doctor-page-title">Sinh hiệu và cận lâm sàng</h2>
          <p className="doctor-page-subtitle">Ghi nhận chỉ số đo và kết quả xét nghiệm vào phiếu khám của người dân.</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={2} completedThrough={1} />

      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      <form className="doctor-vitals-form" onSubmit={saveVitals} noValidate>
        <section className="doctor-vitals-panel">
          <div className="doctor-vitals-panel-heading">
            <div><span className="doctor-section-eyebrow">CHỈ SỐ TẠI LƯỢT KHÁM</span><h3>Sinh hiệu và nhân trắc</h3><p>Nhập theo kết quả đo thực tế; BMI được tính tự động khi đủ dữ liệu.</p></div>
            <span className="doctor-vitals-panel-icon"><Activity size={20} /></span>
          </div>

          <div className="doctor-vitals-measurement-grid">
            {MEASUREMENTS.map(({ key, label, unit, placeholder, icon: Icon, step }) => (
              <label className="doctor-vitals-field" key={key}>
                <span>{label}</span>
                <div className={`doctor-vitals-input-wrap${errors[key] ? " has-error" : ""}`}>
                  <Icon size={17} aria-hidden="true" />
                  <input type="number" min="0" step={step} inputMode="decimal" value={draft[key]} onChange={(event) => setMeasurement(key, event.target.value)} placeholder={placeholder} aria-label={label} aria-invalid={Boolean(errors[key])} />
                  <small>{unit}</small>
                </div>
                {errors[key] && <em>{errors[key]}</em>}
              </label>
            ))}
            <label className="doctor-vitals-field doctor-vitals-bp-field">
              <span>Huyết áp</span>
              <div className="doctor-vitals-bp-inputs">
                <div className={`doctor-vitals-input-wrap${errors.systolic ? " has-error" : ""}`}>
                  <input type="number" min="0" step="1" inputMode="numeric" value={draft.systolic} onChange={(event) => setMeasurement("systolic", event.target.value)} placeholder="Tâm thu" aria-label="Huyết áp tâm thu" aria-invalid={Boolean(errors.systolic)} />
                </div>
                <span aria-hidden="true">/</span>
                <div className={`doctor-vitals-input-wrap${errors.diastolic ? " has-error" : ""}`}>
                  <input type="number" min="0" step="1" inputMode="numeric" value={draft.diastolic} onChange={(event) => setMeasurement("diastolic", event.target.value)} placeholder="Tâm trương" aria-label="Huyết áp tâm trương" aria-invalid={Boolean(errors.diastolic)} />
                  <small>mmHg</small>
                </div>
              </div>
              {(errors.systolic || errors.diastolic) && <em>{errors.systolic || errors.diastolic}</em>}
            </label>
          </div>

          <div className="doctor-vitals-bmi-summary">
            <span className="doctor-vitals-bmi-icon"><Scale size={19} /></span>
            <div><strong>BMI tự tính</strong><span>{bmi ? `Cân nặng / chiều cao² = ${bmi.toFixed(1)} kg/m²` : "Cần nhập chiều cao và cân nặng hợp lệ để tính BMI."}</span></div>
            <strong className="doctor-vitals-bmi-value">{bmi ? bmi.toFixed(1) : "—"}<small>kg/m²</small></strong>
          </div>
        </section>

        <section className="doctor-vitals-panel">
          <div className="doctor-vitals-panel-heading">
            <div><span className="doctor-section-eyebrow">THEO NỘI DUNG GÓI KHÁM</span><h3>Kết quả cận lâm sàng <small>(nếu có)</small></h3><p>Có thể để trống mục chưa được chỉ định hoặc chưa có kết quả.</p></div>
            <span className="doctor-vitals-panel-icon is-blue"><FileText size={20} /></span>
          </div>
          <div className="doctor-vitals-labs-wrap">
            <table className="doctor-vitals-labs-table">
              <thead><tr><th>Chỉ định</th><th>Kết quả</th><th>Đơn vị</th><th>Đánh giá</th></tr></thead>
              <tbody>
                {DOCTOR_VITALS_LAB_ITEMS.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.label}</strong></td>
                    <td>
                      <input
                        type={item.id === "ecg" ? "text" : "number"}
                        min={item.id === "ecg" ? undefined : "0"}
                        step={item.id === "ecg" ? undefined : "0.1"}
                        inputMode={item.id === "ecg" ? "text" : "decimal"}
                        className={errors[`lab-${item.id}`] ? "has-error" : ""}
                        value={draft.labResults[item.id] ?? ""}
                        onChange={(event) => setLabResult(item.id, event.target.value)}
                        placeholder="Chưa nhập"
                        aria-label={`Kết quả ${item.label}`}
                        aria-invalid={Boolean(errors[`lab-${item.id}`])}
                      />
                      {errors[`lab-${item.id}`] && <em className="doctor-vitals-lab-error">{errors[`lab-${item.id}`]}</em>}
                    </td>
                    <td>{item.unit}</td>
                    <td><span className="doctor-vitals-not-assessed">{draft.labResults[item.id]?.trim() ? "Chờ đối chiếu ngưỡng" : "Chưa nhập"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="doctor-vitals-threshold-note"><ShieldCheck size={16} /><span>Chưa cấu hình ngưỡng tham chiếu. Bác sĩ cần tự đánh giá; hệ thống không tự xem chỉ số là bình thường khi thiếu ngưỡng đối chiếu.</span></div>
        </section>

        <section className="doctor-vitals-alert-panel" aria-live="polite">
          <div className="doctor-vitals-alert-heading"><span><AlertTriangle size={19} /></span><div><strong>Rà soát dữ liệu</strong><small>Chỉ hiển thị cảnh báo khi có đủ dữ liệu và ngưỡng áp dụng.</small></div></div>
          {bmi ? (
            <div className="doctor-vitals-alert-row"><CheckCircle2 size={17} /><span>Đã tính BMI là {bmi.toFixed(1)} kg/m². Chưa thể phân loại do chưa có ngưỡng áp dụng.</span></div>
          ) : (
            <div className="doctor-vitals-alert-row is-muted"><Activity size={17} /><span>Nhập chiều cao và cân nặng để hệ thống tính BMI.</span></div>
          )}
          <div className="doctor-vitals-alert-row is-muted"><ShieldCheck size={17} /><span>Các chỉ số còn lại sẽ được đối chiếu khi có bộ ngưỡng tương ứng.</span></div>
        </section>

        {saveMessage && <div className="doctor-vitals-save-message" role="status"><CheckCircle2 size={17} />{saveMessage}</div>}

        <footer className="doctor-vitals-actions">
          <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Về hồ sơ người dân</button>
          <div>
            <button type="button" className="doctor-button doctor-button--secondary" onClick={saveDraft}><Save size={16} /> Lưu nháp</button>
            <button type="submit" className="doctor-button doctor-button--primary"><ArrowRight size={16} /> Lưu và tiếp tục</button>
          </div>
        </footer>
      </form>
    </section>
  );
}
