import {
  Activity,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  Send,
  Stethoscope,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { scrollToFirstError } from "../utils/scrollToError";
import {
  DOCTOR_REFERRAL_HOSPITALS,
  DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS,
} from "../data/doctorReferralConfig";
import { labResultValue } from "../data/doctorVitalsConfig";
import type { DoctorLabResult } from "../types/doctor";
import type {
  DoctorAppointment,
  DoctorConclusionDraft,
  DoctorReferralDraft,
  DoctorVitalsDraft,
} from "../types/doctor";
import { calculateBmi } from "../utils/doctorVitals";
import DoctorExamPatientBar from "./DoctorExamPatientBar";
import DoctorWorkflowStepper, { type DoctorWorkflowNavigation } from "./DoctorWorkflowStepper";
import "./DoctorReferralScreen.css";

interface DoctorReferralScreenProps extends DoctorWorkflowNavigation {
  appointment: DoctorAppointment;
  vitals: DoctorVitalsDraft;
  labResults: DoctorLabResult[];
  conclusion: DoctorConclusionDraft;
  draft: DoctorReferralDraft;
  sent: boolean;
  onDraftChange: (draft: DoctorReferralDraft) => void;
  onBack: () => void;
  onViewHealthRecord: () => void;
  onSend: () => void;
  onCompleteExam: () => void;
}

function buildClinicalMeasurements(vitals: DoctorVitalsDraft, labResults: DoctorLabResult[]) {
  const measurements = [
    vitals.systolic && vitals.diastolic ? `Huyết áp ${vitals.systolic}/${vitals.diastolic} mmHg` : "",
    vitals.pulse ? `Mạch ${vitals.pulse} lần/phút` : "",
    vitals.temperatureC ? `Nhiệt độ ${vitals.temperatureC}°C` : "",
    calculateBmi(vitals) ? `BMI ${calculateBmi(vitals)?.toFixed(1)}` : "",
    vitals.waistCm ? `Vòng bụng ${vitals.waistCm} cm` : "",
  ].filter(Boolean);

  return [...measurements, ...labResults.map((item) => (item.name ?? "Kết quả") + ": " + labResultValue(item))];
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

function DraftForm({
  appointment,
  draft,
  vitals,
  labResults,
  conclusion,
  onDraftChange,
  onBack,
  onSend,
}: Omit<DoctorReferralScreenProps, "sent" | "onCompleteExam" | "onViewHealthRecord">) {
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (errors.length) scrollToFirstError('.doctor-referral-field [aria-invalid="true"], .doctor-referral-errors');
  }, [errors]);
  const [saveMessage, setSaveMessage] = useState("");
  const [hospitalMenuOpen, setHospitalMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const hospitalBoxRef = useRef<HTMLDivElement>(null);
  const hospitalListId = useId();
  const measurements = buildClinicalMeasurements(vitals, labResults);

  const normalizedQuery = normalizeSearch(draft.receivingFacility);
  const exactHospitalMatch = DOCTOR_REFERRAL_HOSPITALS.some(
    (item) => normalizeSearch(item.name) === normalizedQuery,
  );
  const filteredHospitals = !normalizedQuery || exactHospitalMatch
    ? DOCTOR_REFERRAL_HOSPITALS
    : DOCTOR_REFERRAL_HOSPITALS.filter((item) =>
      normalizeSearch(`${item.name} ${item.specialty}`).includes(normalizedQuery),
    );

  useEffect(() => {
    if (!hospitalMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (!hospitalBoxRef.current?.contains(event.target as Node)) {
        setHospitalMenuOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [hospitalMenuOpen]);

  const selectHospital = (name: string) => {
    updateDraft({ receivingFacility: name });
    setHospitalMenuOpen(false);
    setHighlightedIndex(-1);
  };

  const handleHospitalKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHospitalMenuOpen(true);
      setHighlightedIndex((current) =>
        filteredHospitals.length ? (current + 1) % filteredHospitals.length : -1,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHospitalMenuOpen(true);
      setHighlightedIndex((current) =>
        filteredHospitals.length
          ? (current <= 0 ? filteredHospitals.length - 1 : current - 1)
          : -1,
      );
    } else if (event.key === "Enter" && hospitalMenuOpen && highlightedIndex >= 0 && filteredHospitals[highlightedIndex]) {
      event.preventDefault();
      selectHospital(filteredHospitals[highlightedIndex].name);
    } else if (event.key === "Escape") {
      setHospitalMenuOpen(false);
      setHighlightedIndex(-1);
    }
  };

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

            <div className="doctor-referral-field" ref={hospitalBoxRef}>
              <label htmlFor={`${hospitalListId}-input`}>
                Bệnh viện nhận chuyển tuyến <small>Bắt buộc</small>
              </label>
              <div className="doctor-referral-combobox">
                <input
                  id={`${hospitalListId}-input`}
                  role="combobox"
                  aria-expanded={hospitalMenuOpen}
                  aria-controls={hospitalListId}
                  aria-autocomplete="list"
                  autoComplete="off"
                  maxLength={160}
                  value={draft.receivingFacility}
                  onFocus={() => setHospitalMenuOpen(true)}
                  onChange={(event) => {
                    updateDraft({ receivingFacility: event.target.value });
                    setHospitalMenuOpen(true);
                    setHighlightedIndex(-1);
                  }}
                  onKeyDown={handleHospitalKeyDown}
                  placeholder="Chọn từ danh sách hoặc nhập tên bệnh viện..."
                  aria-invalid={errors.some((error) => error.includes("bệnh viện"))}
                />
                <div className="doctor-referral-combobox-actions">
                  {draft.receivingFacility && (
                    <button
                      type="button"
                      className="doctor-referral-combobox-btn"
                      aria-label="Xóa tên bệnh viện"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        updateDraft({ receivingFacility: "" });
                        setHospitalMenuOpen(true);
                        setHighlightedIndex(-1);
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    className={`doctor-referral-combobox-btn${hospitalMenuOpen ? " is-open" : ""}`}
                    aria-label={hospitalMenuOpen ? "Đóng danh sách bệnh viện" : "Mở danh sách bệnh viện"}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setHospitalMenuOpen((open) => !open)}
                  >
                    <ChevronDown size={17} />
                  </button>
                </div>

                {hospitalMenuOpen && (
                  <ul id={hospitalListId} className="doctor-referral-hospital-list" role="listbox">
                    {filteredHospitals.length > 0 ? (
                      filteredHospitals.map((hospital, index) => {
                        const selected = normalizeSearch(draft.receivingFacility) === normalizeSearch(hospital.name);
                        return (
                          <li key={hospital.name} role="option" aria-selected={selected}>
                            <button
                              type="button"
                              className={`doctor-referral-hospital-option${index === highlightedIndex ? " is-highlighted" : ""}${selected ? " is-selected" : ""}`}
                              onMouseDown={(event) => {
                                event.preventDefault();
                                selectHospital(hospital.name);
                              }}
                              onMouseEnter={() => setHighlightedIndex(index)}
                            >
                              <strong>{hospital.name}</strong>
                              <span>{hospital.specialty}</span>
                            </button>
                          </li>
                        );
                      })
                    ) : (
                      <li className="doctor-referral-hospital-empty">
                        Không có trong danh sách gợi ý — tiếp tục nhập để dùng tên "{draft.receivingFacility.trim()}".
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>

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
          <button type="button" className="doctor-button doctor-button--primary" onClick={sendReferral}><Send size={16} /> Lưu hồ sơ chuyển tuyến</button>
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
        <h3>Hồ sơ đã được lưu</h3>
        <p>Hồ sơ chuyển tuyến của <strong>{appointment.fullName}</strong> đã được ghi nhận.</p>

        <div className="doctor-referral-result-details">
          <div><span>Cơ sở tiếp nhận</span><strong>{draft.receivingFacility}</strong></div>
          <div><span>Thời hạn hồ sơ</span><strong>{DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS} ngày làm việc kể từ khi lập</strong></div>
          <div><span>Trạng thái</span><strong>Chờ gửi</strong></div>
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
  const {
    appointment, draft, sent, completedThrough = 3, maxAccessibleStep, onStepSelect,
    onDraftChange, onBack, onViewHealthRecord, onSend, onCompleteExam,
  } = props;

  return (
    <section className="doctor-referral-screen">
      <header className="doctor-referral-heading">
        <div>
          <span className="doctor-section-eyebrow">BƯỚC 4 · ĐIỀU TRỊ VÀ CHUYỂN TUYẾN</span>
          <h2 className="doctor-page-title">{sent ? "Hồ sơ chuyển tuyến đã lập" : "Lập hồ sơ chuyển tuyến"}</h2>
          <p className="doctor-page-subtitle">{sent ? "Kiểm tra thông tin hồ sơ và kết thúc lượt khám." : "Tổng hợp lý do, bệnh sử và diễn biến để chuyển người dân đến cơ sở phù hợp."}</p>
        </div>
      </header>

      <DoctorWorkflowStepper currentStep={4} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />
      <DoctorExamPatientBar appointment={appointment} onViewHealthRecord={onViewHealthRecord} />

      {sent ? (
        <ReferralSent appointment={appointment} draft={draft} onBack={onBack} onCompleteExam={onCompleteExam} />
      ) : (
        <DraftForm
          appointment={appointment}
          draft={draft}
          vitals={props.vitals}
          labResults={props.labResults}
          conclusion={props.conclusion}
          onDraftChange={onDraftChange}
          onBack={onBack}
          onSend={onSend}
        />
      )}
    </section>
  );
}
