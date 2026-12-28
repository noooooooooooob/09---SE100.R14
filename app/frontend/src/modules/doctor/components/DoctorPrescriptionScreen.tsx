import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FileText,
  Pill,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { scrollToFirstError } from "../utils/scrollToError";
import { doctorApi, doctorRequestError, type DoctorMedicine } from "../services/doctorApi";
import type {
  DoctorAppointment,
  DoctorPrescriptionDraft,
  DoctorPrescriptionLineDraft,
} from "../types/doctor";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorPrescriptionScreen.css";

interface DoctorPrescriptionScreenProps {
  appointment: DoctorAppointment;
  draft: DoctorPrescriptionDraft;
  confirmed: boolean;
  completedThrough?: number;
  maxAccessibleStep?: number;
  onStepSelect?: (step: number) => void;
  onDraftChange: (draft: DoctorPrescriptionDraft) => void;
  onBack: () => void;
  onViewHealthRecord: () => void;
  onConfirm: () => void;
  onOpenReferral: () => void;
  onCompleteExam: () => void;
}

function getValidationErrors(draft: DoctorPrescriptionDraft) {
  const errors: string[] = [];
  if (!draft.items.length) errors.push("Thêm ít nhất một thuốc vào đơn.");

  draft.items.forEach((item, index) => {
    const prefix = `Thuốc ${index + 1}`;
    if (!item.quantity || Number(item.quantity) < 1 || !Number.isInteger(Number(item.quantity))) {
      errors.push(`${prefix}: nhập số lượng là số nguyên lớn hơn 0.`);
    }
    if (!item.dosage.trim()) errors.push(`${prefix}: nhập liều dùng.`);
    if (!item.usage.trim()) errors.push(`${prefix}: nhập cách dùng.`);
    if (!item.days || Number(item.days) < 1 || !Number.isInteger(Number(item.days))) {
      errors.push(`${prefix}: nhập số ngày dùng là số nguyên lớn hơn 0.`);
    }
  });

  return errors;
}

function createPrescriptionLine(medicine: DoctorMedicine): DoctorPrescriptionLineDraft {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    medicineCode: medicine.code,
    medicineName: medicine.name,
    unit: medicine.unit,
    quantity: "",
    dosage: "",
    usage: "",
    days: "",
  };
}

function PrescriptionLines({
  items,
  editable,
  onChange,
  onRemove,
}: {
  items: DoctorPrescriptionLineDraft[];
  editable: boolean;
  onChange?: (id: string, changes: Partial<DoctorPrescriptionLineDraft>) => void;
  onRemove?: (id: string) => void;
}) {
  if (!items.length) {
    return (
      <div className="doctor-prescription-empty">
        <Pill size={22} />
        <strong>Chưa có thuốc trong đơn</strong>
        <span>Thêm thuốc để ghi liều dùng và cách dùng.</span>
      </div>
    );
  }

  return (
    <div className="doctor-prescription-lines">
      {items.map((item, index) => (
        <article className="doctor-prescription-line" key={item.id}>
          <div className="doctor-prescription-line-heading">
            <span className="doctor-prescription-line-number">{index + 1}</span>
            <div><strong>{item.medicineName}</strong><span>Đơn vị {item.unit}</span></div>
            {editable && onRemove && <button type="button" className="doctor-prescription-remove" aria-label={`Xóa ${item.medicineName}`} onClick={() => onRemove(item.id)}><Trash2 size={17} /></button>}
          </div>

          <div className="doctor-prescription-fields">
            <label><span>Số lượng <small>({item.unit.toLowerCase()})</small></span><input type="number" min="1" step="1" inputMode="numeric" value={item.quantity} readOnly={!editable} onChange={(event) => onChange?.(item.id, { quantity: event.target.value })} placeholder="Ví dụ 30" /></label>
            <label><span>Liều dùng</span><input value={item.dosage} readOnly={!editable} onChange={(event) => onChange?.(item.id, { dosage: event.target.value })} placeholder="Ví dụ: 1 viên/lần" /></label>
            <label><span>Cách dùng</span><input value={item.usage} readOnly={!editable} onChange={(event) => onChange?.(item.id, { usage: event.target.value })} placeholder="Ví dụ: uống sau ăn" /></label>
            <label><span>Số ngày dùng</span><div className="doctor-prescription-days"><input type="number" min="1" step="1" inputMode="numeric" value={item.days} readOnly={!editable} onChange={(event) => onChange?.(item.id, { days: event.target.value })} placeholder="Ví dụ 30" /><span>ngày</span></div></label>
          </div>
        </article>
      ))}
    </div>
  );
}

function PrescriptionResult({
  appointment,
  draft,
  onBack,
  onOpenReferral,
  onCompleteExam,
}: {
  appointment: DoctorAppointment;
  draft: DoctorPrescriptionDraft;
  onBack: () => void;
  onOpenReferral: () => void;
  onCompleteExam: () => void;
}) {
  return (
    <>
      <section className="doctor-prescription-result-card" aria-live="polite">
        <span className="doctor-prescription-result-icon"><CheckCircle2 size={32} /></span>
        <span className="doctor-section-eyebrow">KÊ ĐƠN THUỐC BHYT</span>
        <h3>Đơn thuốc đã được lập</h3>
        <p>Đơn thuốc của <strong>{appointment.fullName}</strong> đã được lập.</p>

        <div className="doctor-prescription-result-meta">
          <div><span>Ngày kê</span><strong>Hôm nay</strong></div>
          <div><span>Mã lịch khám</span><strong>{appointment.id}</strong></div>
          <div><span>Trạng thái</span><strong className="doctor-prescription-saved"><ShieldCheck size={16} /> Đã lập</strong></div>
          <div><span>Số loại thuốc</span><strong>{draft.items.length}</strong></div>
        </div>

        <div className="doctor-prescription-result-list">
          <h4><ClipboardList size={18} /> Chi tiết đơn thuốc</h4>
          <PrescriptionLines items={draft.items} editable={false} />
          {draft.instructions.trim() && <p className="doctor-prescription-instructions"><strong>Lời dặn:</strong> {draft.instructions}</p>}
        </div>

      </section>

      <footer className="doctor-prescription-actions doctor-prescription-result-actions">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Về kết luận</button>
        <div>
          <button type="button" className="doctor-button doctor-button--secondary" onClick={onOpenReferral}><FileText size={16} /> Lập hồ sơ chuyển tuyến</button>
          <button type="button" className="doctor-button doctor-button--primary" onClick={onCompleteExam}><CheckCircle2 size={17} /> Hoàn tất lượt khám</button>
        </div>
      </footer>
    </>
  );
}

export default function DoctorPrescriptionScreen({
  appointment,
  draft,
  confirmed,
  completedThrough = 3,
  maxAccessibleStep,
  onStepSelect,
  onDraftChange,
  onBack,
  onViewHealthRecord,
  onConfirm,
  onOpenReferral,
  onCompleteExam,
}: DoctorPrescriptionScreenProps) {
  const [query, setQuery] = useState("");
  const [medicineCode, setMedicineCode] = useState("");
  const [catalog, setCatalog] = useState<DoctorMedicine[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const medicine = catalog.find((drug) => drug.code === medicineCode);
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (errors.length) scrollToFirstError(".doctor-prescription-errors");
  }, [errors]);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    if (confirmed) return;
    const controller = new AbortController();
    const delay = window.setTimeout(() => {
      setCatalogError("");
      void doctorApi.medicines(query.trim(), controller.signal).then((results) => {
        if (!controller.signal.aborted) setCatalog(results);
      }).catch((reason) => {
        if (!controller.signal.aborted) setCatalogError(doctorRequestError(reason, "Không tải được danh mục thuốc."));
      });
    }, 200);
    return () => { window.clearTimeout(delay); controller.abort(); };
  }, [query, confirmed]);

  const updateDraft = (changes: Partial<DoctorPrescriptionDraft>) => {
    onDraftChange({ ...draft, ...changes });
    setErrors([]);
    setSaveMessage("");
  };

  const addMedicine = () => {
    if (!medicine || draft.items.some((item) => item.medicineCode === medicine.code)) return;
    const line = createPrescriptionLine(medicine);
    updateDraft({ items: [...draft.items, line] });
    setMedicineCode("");
  };

  const updateMedicine = (id: string, changes: Partial<DoctorPrescriptionLineDraft>) => {
    updateDraft({ items: draft.items.map((item) => item.id === id ? { ...item, ...changes } : item) });
  };

  const removeMedicine = (id: string) => {
    updateDraft({ items: draft.items.filter((item) => item.id !== id) });
  };

  const saveDraft = () => {
    setSaveMessage("Bản nháp đơn thuốc được giữ trong phiên làm việc này.");
  };

  const confirmPrescription = () => {
    const nextErrors = getValidationErrors(draft);
    setErrors(nextErrors);
    if (nextErrors.length) {
      setSaveMessage("");
      return;
    }
    onConfirm();
  };

  return (
    <section className="doctor-prescription-screen">
      <header className="doctor-prescription-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 4 · ĐIỀU TRỊ</span>
          <h2 className="doctor-page-title">{confirmed ? "Đơn thuốc BHYT đã lập" : "Kê đơn thuốc BHYT"}</h2>
          <p className="doctor-page-subtitle">{confirmed ? "Rà soát đơn đã lập và chọn tiếp tục chuyển tuyến hoặc hoàn tất lượt khám." : "Chọn thuốc thuộc danh mục được phép kê, ghi liều dùng và xác nhận đơn."}</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={4} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />
      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      {confirmed ? (
        <PrescriptionResult appointment={appointment} draft={draft} onBack={onBack} onOpenReferral={onOpenReferral} onCompleteExam={onCompleteExam} />
      ) : (
        <>
          <div className="doctor-prescription-notices">
            <div className="doctor-prescription-notice is-insurance"><ShieldCheck size={19} /><div><strong>Kê trong phạm vi BHYT</strong><span>Chỉ dùng thuốc được phép kê và thuộc phạm vi điều trị tại trạm y tế.</span></div></div>
          </div>

          <section className="doctor-prescription-panel">
            <div className="doctor-prescription-panel-heading">
              <div><span className="doctor-section-eyebrow">ĐƠN THUỐC BHYT</span><h3>Thêm thuốc vào đơn</h3><p>Nhập thông tin thuốc và hướng dẫn sử dụng.</p></div>
              <span className="doctor-prescription-panel-icon"><Pill size={20} /></span>
            </div>
            <div className="doctor-prescription-add-row">
              <label htmlFor="doctor-prescription-name">Tên thuốc và đơn vị</label>
              <div>
                <input id="doctor-prescription-name" value={query} onChange={(event) => {
                  setQuery(event.target.value);
                  setMedicineCode("");
                }} maxLength={150} placeholder="Tìm tên thuốc" />
                <select aria-label="Chọn thuốc BHYT" value={medicineCode} onChange={(event) => setMedicineCode(event.target.value)}>
                  <option value="">Chọn thuốc</option>
                  {catalog.map((drug) => <option key={drug.code} value={drug.code} disabled={draft.items.some((item) => item.medicineCode === drug.code)}>
                    {drug.name} · {drug.unit}
                  </option>)}
                </select>
                <button type="button" className="doctor-button doctor-button--primary" disabled={!medicine} onClick={addMedicine}><Plus size={17} /> Thêm thuốc</button>
              </div>
              {catalogError && <p role="alert">{catalogError}</p>}
            </div>
          </section>

          <section className="doctor-prescription-panel">
            <div className="doctor-prescription-panel-heading doctor-prescription-lines-heading">
              <div><span className="doctor-section-eyebrow">CHI TIẾT ĐƠN</span><h3>Thuốc đã chọn <span>{draft.items.length}</span></h3><p>Nhập đủ số lượng, liều dùng, cách dùng và số ngày cho từng thuốc.</p></div>
            </div>
            <PrescriptionLines items={draft.items} editable onChange={updateMedicine} onRemove={removeMedicine} />
          </section>

          <section className="doctor-prescription-panel doctor-prescription-instruction-panel">
            <label htmlFor="doctor-prescription-instructions"><span>Lời dặn của bác sĩ <small>(không bắt buộc)</small></span><textarea id="doctor-prescription-instructions" rows={3} maxLength={100} value={draft.instructions} onChange={(event) => updateDraft({ instructions: event.target.value })} placeholder="Ghi lưu ý sử dụng thuốc..." /></label>
          </section>

          {errors.length > 0 && <div className="doctor-prescription-errors" role="alert"><strong>Kiểm tra lại thông tin đơn thuốc</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
          {saveMessage && <div className="doctor-prescription-save-message" role="status"><CheckCircle2 size={17} />{saveMessage}</div>}

          <footer className="doctor-prescription-actions">
            <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại kết luận</button>
            <div>
              <button type="button" className="doctor-button doctor-button--secondary" onClick={saveDraft}>Lưu nháp</button>
              <button type="button" className="doctor-button doctor-button--primary" onClick={confirmPrescription}><CheckCircle2 size={17} /> Xác nhận đơn thuốc</button>
            </div>
          </footer>
        </>
      )}
    </section>
  );
}
