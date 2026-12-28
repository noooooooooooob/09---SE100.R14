import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  Ruler,
  Save,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { indicationErrorKey } from "../data/doctorVitalsConfig";
import { doctorApi } from "../services/doctorApi";
import type { DoctorAppointment, DoctorIndication, DoctorLabResult, DoctorVitalsDraft } from "../types/doctor";
import { scrollToFirstError } from "../utils/scrollToError";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorIndicationResults from "./DoctorIndicationResults";
import DoctorWorkflowStepper, { type DoctorWorkflowNavigation } from "./DoctorWorkflowStepper";
import "./DoctorVitalsScreen.css";

interface DoctorVitalsScreenProps extends DoctorWorkflowNavigation {
  appointment: DoctorAppointment;
  indications: DoctorIndication[];
  labResults: DoctorLabResult[];
  draft: DoctorVitalsDraft;
  onDraftChange: (draft: DoctorVitalsDraft) => void;
  onBack: () => void;
  onViewHealthRecord: () => void;
  onSave: () => Promise<boolean>;
  onContinue: () => void;
}

type MeasurementKey = Exclude<keyof DoctorVitalsDraft, "indicationResults">;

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

export default function DoctorVitalsScreen({
  appointment,
  indications,
  labResults,
  draft,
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
  };

  const setIndicationResult = (id: string, values: Record<string, string> | null) => {
    onDraftChange({ ...draft, indicationResults: { ...draft.indicationResults, [id]: values } });
    setErrors((current) => {
      const next = { ...current };
      for (const field of indications.find((item) => item.maChiDinh === id)?.fields ?? []) {
        if (values === null || values[field.code] !== draft.indicationResults[id]?.[field.code]) {
          delete next[indicationErrorKey(id, field.code)];
        }
      }
      return next;
    });
    setSaveMessage("");
    setFormProblem("");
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
    for (const item of indications) {
      for (const field of item.fields) {
        const value = draft.indicationResults[item.maChiDinh]?.[field.code]?.trim();
        if (!value || field.type !== "NUMBER") continue;
        const parsed = Number(value.replace(",", "."));
        if (!Number.isFinite(parsed) || parsed < 0) {
          nextErrors[indicationErrorKey(item.maChiDinh, field.code)] = "Nhập kết quả số hợp lệ.";
        }
      }
    }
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
    if (await onSave()) setSaveMessage("Đã lưu sinh hiệu và kết quả cận lâm sàng vào phiếu khám.");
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
      ...Object.values(draft.indicationResults).flatMap((fields) => Object.values(fields ?? {})),
    ].some((value) => value.trim()) || labResults.some((row) =>
      row.maChiDinh === null || !indications.some(({ maChiDinh }) => maChiDinh === row.maChiDinh),
    );
    if (!hasAnyValue) {
      setFormProblem("Chưa thể lưu: hãy nhập ít nhất một chỉ số sinh hiệu hoặc kết quả cận lâm sàng.");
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

      <DoctorWorkflowStepper currentStep={2} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />

      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      <form className="doctor-vitals-form" onSubmit={saveVitals} noValidate>
        <div className="doctor-vitals-grid">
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

          <DoctorIndicationResults
            indications={indications}
            saved={labResults}
            draft={draft.indicationResults}
            errors={errors}
            onChange={setIndicationResult}
          />
        </div>

        <section className="doctor-vitals-alert-panel" aria-live="polite">
          <div className="doctor-vitals-alert-heading"><span><AlertTriangle size={19} /></span><div><strong>Rà soát dữ liệu</strong><small>{ruleStatusFailed
            ? "Không tải được cấu hình UC27; kết quả rà soát tự động đang tạm thời không khả dụng."
            : configuredMetrics === null
              ? "Đang kiểm tra bộ ngưỡng đang bật trong THAMSO."
              : configuredMetrics.length
                ? `Đang bật ngưỡng cho: ${configuredMetricLabels.join(", ")}. Hệ thống rà soát lại khi lưu sinh hiệu.`
                : "Chưa có bộ ngưỡng UC27 đang bật trong THAMSO."}</small></div></div>
          {bmi ? (
            <div className="doctor-vitals-alert-row"><CheckCircle2 size={17} /><span>{configuredMetrics === null
              ? `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Đang kiểm tra ngưỡng áp dụng.`
              : configuredMetrics.includes("BMI")
                ? `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Hệ thống sẽ rà soát theo ngưỡng UC27 khi lưu.`
                : `Đã tính BMI là ${bmi.toFixed(1)} kg/m². Chưa cấu hình ngưỡng BMI; bác sĩ cần tự đánh giá.`}</span></div>
          ) : (
            <div className="doctor-vitals-alert-row is-muted"><Activity size={17} /><span>Nhập chiều cao và cân nặng để hệ thống tính BMI.</span></div>
          )}
          <div className="doctor-vitals-alert-row is-muted"><ShieldCheck size={17} /><span>{ruleStatusFailed
            ? "Không thể kiểm tra ngưỡng đang bật. Bác sĩ cần tự đánh giá các chỉ số."
            : configuredMetrics === null
              ? "Đang tải trạng thái đối chiếu các chỉ số."
              : configuredMetrics.length
                ? `Các chỉ số có ngưỡng: ${configuredMetricLabels.join(", ")}. Ngưỡng khác chưa được bật sẽ cần bác sĩ tự đánh giá.`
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
