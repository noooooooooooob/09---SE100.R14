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
import { useEffect, useState, type FormEvent } from "react";
import { DOCTOR_VITALS_LAB_ITEMS } from "../data/doctorVitalsConfig";
import { doctorApi } from "../services/doctorApi";
import type { DoctorAppointment, DoctorRiskLevel, DoctorVitalsDraft } from "../types/doctor";
import { scrollToFirstError } from "../utils/scrollToError";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorVitalsScreen.css";

interface DoctorVitalsScreenProps {
  appointment: DoctorAppointment;
  draft: DoctorVitalsDraft;
  hasSavedMeasurements: boolean;
  suggestedRiskLevel: DoctorRiskLevel | null;
  completedThrough?: number;
  maxAccessibleStep?: number;
  onStepSelect?: (step: number) => void;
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

const RISK_METRIC_LABELS: Record<string, string> = {
  BMI: "BMI",
  SYSTOLIC: "huyết áp tâm thu",
  DIASTOLIC: "huyết áp tâm trương",
  WAIST_CM: "vòng bụng",
  FASTING_GLUCOSE: "đường huyết lúc đói",
};

function labAssessment(itemId: string, value: string, metrics: string[] | null, failed: boolean) {
  if (!value.trim()) return "Chưa nhập";
  if (failed) return "Không tải được ngưỡng";
  if (metrics === null) return "Đang tải ngưỡng";
  if (itemId === "fasting-glucose" && metrics.includes("FASTING_GLUCOSE")) return "Rà soát khi lưu";
  return "Bác sĩ tự đánh giá";
}

export default function DoctorVitalsScreen({
  appointment,
  draft,
  hasSavedMeasurements,
  suggestedRiskLevel,
  completedThrough = 1,
  maxAccessibleStep,
  onStepSelect,
  onDraftChange,
  onBack,
  onViewHealthRecord,
  onSave,
  onContinue,
}: DoctorVitalsScreenProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveMessage, setSaveMessage] = useState("");
  const [formProblem, setFormProblem] = useState("");
  const [focusRequest, setFocusRequest] = useState(0);
  const [configuredMetrics, setConfiguredMetrics] = useState<string[] | null>(null);
  const [ruleStatusFailed, setRuleStatusFailed] = useState(false);
  const [reviewState, setReviewState] = useState<"needs-save" | "reviewed">(
    hasSavedMeasurements ? "reviewed" : "needs-save",
  );
  const bmi = calculateBmi(draft);

  useEffect(() => {
    const controller = new AbortController();
    doctorApi.riskRuleStatus(controller.signal)
      .then((status) => {
        if (!controller.signal.aborted) {
          setConfiguredMetrics(status.configuredMetrics);
          setRuleStatusFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setRuleStatusFailed(true);
      });
    return () => controller.abort();
  }, []);

  const configuredMetricLabels = configuredMetrics?.map((metric) => RISK_METRIC_LABELS[metric] ?? metric) ?? [];
  const missingConfiguredInputs = configuredMetrics ? [
    ...(configuredMetrics.includes("BMI") && (!draft.heightCm.trim() || !draft.weightKg.trim())
      ? ["chiều cao và cân nặng để tính BMI"] : []),
    ...(configuredMetrics.some((metric) => metric === "SYSTOLIC" || metric === "DIASTOLIC")
      && (!draft.systolic.trim() || !draft.diastolic.trim())
      ? ["huyết áp tâm thu và tâm trương"] : []),
    ...(configuredMetrics.includes("WAIST_CM") && !draft.waistCm.trim() ? ["vòng bụng"] : []),
    ...(configuredMetrics.includes("FASTING_GLUCOSE") && !draft.labResults["fasting-glucose"]?.trim()
      ? ["đường huyết lúc đói"] : []),
  ] : [];
  const missingInputsMessage = missingConfiguredInputs.length
    ? ` Còn thiếu: ${missingConfiguredInputs.join(", ")}.`
    : "";
  const reviewComplete = reviewState === "reviewed"
    && configuredMetrics !== null
    && configuredMetrics.length > 0
    && missingConfiguredInputs.length === 0
    && !ruleStatusFailed;

  useEffect(() => {
    if (!focusRequest) return;
    scrollToFirstError('.doctor-vitals-form [aria-invalid="true"]');
  }, [focusRequest]);

  const setMeasurement = (key: MeasurementKey, value: string) => {
    onDraftChange({ ...draft, [key]: value });
    setErrors((current) => (key === "systolic" || key === "diastolic"
      ? { ...current, systolic: "", diastolic: "" } : { ...current, [key]: "" }));
    setSaveMessage("");
    setFormProblem("");
    setReviewState("needs-save");
  };

  const setLabResult = (id: string, value: string) => {
    onDraftChange({ ...draft, labResults: { ...draft.labResults, [id]: value } });
    setErrors((current) => ({ ...current, [`lab-${id}`]: "" }));
    setSaveMessage("");
    setFormProblem("");
    setReviewState("needs-save");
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
    if (draft.systolic.trim() && draft.diastolic.trim() && !nextErrors.systolic && !nextErrors.diastolic
      && Number(draft.systolic) <= Number(draft.diastolic)) {
      nextErrors.systolic = "Huyết áp tâm thu phải lớn hơn huyết áp tâm trương.";
      nextErrors.diastolic = nextErrors.systolic;
    }
    DOCTOR_VITALS_LAB_ITEMS.filter((item) => item.id !== "ecg").forEach((item) => {
      const raw = draft.labResults[item.id] ?? "";
      if (!raw.trim()) return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) nextErrors[`lab-${item.id}`] = "Nhập kết quả số hợp lệ.";
    });
    setErrors(nextErrors);
    const problemCount = new Set(Object.entries(nextErrors).filter(([, message]) => message)
      .map(([key]) => (key === "diastolic" ? "systolic" : key))).size;
    if (problemCount) {
      setSaveMessage("");
      setFormProblem(`Chưa thể lưu: có ${problemCount} mục cần sửa. Các ô viền đỏ phía trên cần được nhập lại.`);
      setFocusRequest((count) => count + 1);
    } else {
      setFormProblem("");
    }
    return problemCount === 0;
  };

  const saveDraft = async () => {
    if (!validate()) return;
    if (await onSave()) {
      setReviewState("reviewed");
      setSaveMessage("Đã lưu sinh hiệu vào phiếu khám.");
    }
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
      setFormProblem("Chưa thể lưu: hãy nhập ít nhất một chỉ số sinh hiệu hoặc kết quả cận lâm sàng.");
      return;
    }
    if (await onSave()) {
      setReviewState("reviewed");
      onContinue();
    }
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

      <DoctorWorkflowStepper currentStep={2} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />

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
                    <td><span className="doctor-vitals-not-assessed">{labAssessment(item.id, draft.labResults[item.id] ?? "", configuredMetrics, ruleStatusFailed)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="doctor-vitals-threshold-note"><ShieldCheck size={16} /><span>{ruleStatusFailed
            ? "Không tải được cấu hình ngưỡng UC27. Bác sĩ cần tự đánh giá các kết quả cận lâm sàng."
            : configuredMetrics === null
              ? "Đang kiểm tra cấu hình ngưỡng tham chiếu…"
              : configuredMetrics.includes("FASTING_GLUCOSE")
                ? "Đường huyết lúc đói sẽ được đối chiếu với ngưỡng tham chiếu khi lưu. Cholesterol và điện tim cần bác sĩ đánh giá."
                : "Chưa bật ngưỡng UC27 cho các kết quả cận lâm sàng. Bác sĩ cần tự đánh giá; cholesterol và ECG chưa được hệ thống đối chiếu."}</span></div>
        </section>

        <section className={`doctor-vitals-alert-panel${reviewComplete ? " is-complete" : ""}`} aria-live="polite">
          <div className="doctor-vitals-alert-heading"><span>{reviewComplete ? <CheckCircle2 size={19} /> : <AlertTriangle size={19} />}</span><div><strong>{reviewComplete ? "Đã rà soát dữ liệu" : "Rà soát dữ liệu"}</strong><small>{ruleStatusFailed
            ? "Không tải được cấu hình UC27; kết quả rà soát tự động đang tạm thời không khả dụng."
            : configuredMetrics === null
              ? "Đang kiểm tra bộ ngưỡng đang bật trong THAMSO."
              : reviewComplete
                ? "Đã lưu và rà soát đủ các chỉ số có ngưỡng."
                : reviewState === "reviewed" && missingConfiguredInputs.length
                  ? `Đã rà soát số đã nhập.${missingInputsMessage}`
                  : configuredMetrics.length
                    ? `Có thay đổi chưa lưu. Hệ thống rà soát: ${configuredMetricLabels.join(", ")} khi lưu sinh hiệu.`
                : "Chưa có bộ ngưỡng UC27 đang bật trong THAMSO."}</small></div></div>
          {bmi ? (
            <div className="doctor-vitals-alert-row"><CheckCircle2 size={17} /><span>{configuredMetrics === null
              ? `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Đang kiểm tra ngưỡng áp dụng.`
              : configuredMetrics.includes("BMI")
                ? `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Hệ thống sẽ rà soát các chỉ số khi lưu.`
                : `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Chưa cấu hình ngưỡng BMI; bác sĩ cần tự đánh giá.`}</span></div>
          ) : (
            <div className="doctor-vitals-alert-row is-muted"><Activity size={17} /><span>Nhập chiều cao và cân nặng để hệ thống tính BMI.</span></div>
          )}
          <div className={`doctor-vitals-alert-row${reviewComplete ? " is-complete" : " is-muted"}`}>
            {reviewComplete ? <CheckCircle2 size={17} /> : <ShieldCheck size={17} />}<span>{ruleStatusFailed
            ? "Không thể kiểm tra ngưỡng đang bật. Bác sĩ cần tự đánh giá các chỉ số."
            : configuredMetrics === null
              ? "Đang tải trạng thái đối chiếu các chỉ số."
              : reviewState === "reviewed" && suggestedRiskLevel !== null
                ? `Đã rà soát: hệ thống gợi ý mức ${suggestedRiskLevel}.${missingInputsMessage} Bác sĩ xác nhận mức cuối cùng.`
                : reviewState === "reviewed"
                  ? `Đã rà soát: chưa có mức nguy cơ gợi ý từ các chỉ số đã nhập.${missingInputsMessage} Bác sĩ xác nhận mức cuối cùng.`
              : configuredMetrics.length
                ? `Chưa rà soát số đo hiện tại. Lưu để hệ thống đánh giá: ${configuredMetricLabels.join(", ")}.${missingInputsMessage}`
                : "Chưa có ngưỡng đối chiếu nào được bật; bác sĩ cần tự đánh giá các chỉ số."}</span></div>
        </section>

        {formProblem && <div className="doctor-vitals-form-problem" role="alert">
          <AlertTriangle size={18} aria-hidden="true" /><span>{formProblem}</span>
          {Object.values(errors).some(Boolean) && <button type="button" onClick={() => setFocusRequest((count) => count + 1)}>Đến ô lỗi</button>}
        </div>}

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
