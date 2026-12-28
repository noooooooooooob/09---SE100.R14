import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Droplets,
  FileText,
  HeartPulse,
  Loader2,
  MapPin,
  Pill,
  Syringe,
  UserRound,
  X,
} from "lucide-react";
import { createContext, lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { displayDate, type HealthRecord as PatientHistory } from "../../citizen/uc07_view_electronic_health_record/health-record/healthRecord";
import { doctorApi, doctorRequestError, type DoctorExamDetail } from "../services/doctorApi";
import { createEmptyDoctorReferralDraft } from "../data/doctorReferralConfig";
import { createEmptyDoctorPrescriptionDraft } from "../data/doctorPrescriptionConfig";
import { createEmptyDoctorVitalsDraft } from "../data/doctorVitalsConfig";
import type {
  DoctorAppointment,
  DoctorConclusionDraft,
  DoctorExamCompletionDraft,
  DoctorHealthVisit,
  DoctorLayoutContext,
  DoctorPrescriptionDraft,
  DoctorReferralDraft,
  DoctorVitalsDraft,
} from "../types/doctor";
import DoctorConclusionScreen from "./DoctorConclusionScreen";
import DoctorPrescriptionScreen from "./DoctorPrescriptionScreen";
import DoctorReferralScreen from "./DoctorReferralScreen";
import DoctorVitalsScreen from "./DoctorVitalsScreen";
import DoctorWorkflowStepper from "./DoctorWorkflowStepper";
import "./DoctorPatientRecordsScreen.css";

const DoctorExamCompletionScreen = lazy(() => import("./DoctorExamCompletionScreen"));

type RecordTab = "chronic" | "allergies" | "vaccinations" | "history";
export type DoctorRecordEntry = "profile" | "vitals";
type RecordView = DoctorRecordEntry | "health-record" | "visit-detail" | "conclusion" | "prescription" | "prescription-result" | "referral" | "referral-result" | "completion";

const RECORD_TABS: Array<{ id: RecordTab; label: string }> = [
  { id: "chronic", label: "Bệnh mạn tính" },
  { id: "allergies", label: "Dị ứng" },
  { id: "vaccinations", label: "Tiêm chủng" },
  { id: "history", label: "Lịch sử khám" },
];

const HistoryContext = createContext<PatientHistory | null>(null);

function useHistoryPresentation() {
  const record = useContext(HistoryContext);
  const matchingNotes = (type: string) => (record?.medicalNotes ?? []).filter((note) =>
    (note.type ?? "").normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().includes(type));
  return {
    bloodType: record?.bloodType,
    priorityGroup: record?.demographics.targetGroup,
    chronicConditions: [...matchingNotes("MAN_TINH"), ...matchingNotes("MAN TINH")].map((note) => ({
      name: note.content || "—", diagnosedAt: displayDate(note.recordedAt), status: "—", facility: "—",
    })),
    allergies: [...matchingNotes("DI_UNG"), ...matchingNotes("DI UNG")].map((note) => ({
      substance: note.content || "—", reaction: "—", severity: "—", recordedAt: displayDate(note.recordedAt),
    })),
    vaccinations: (record?.immunizations ?? []).map((entry) => ({
      vaccine: entry.vaccineName || "—", dose: entry.dose ?? "—", date: displayDate(entry.vaccinatedAt), facility: "—",
    })),
    visits: (record?.exams ?? []).map((exam): DoctorHealthVisit => ({
      id: exam.code, date: displayDate(exam.examinedAt), packageName: "Lần khám đã hoàn tất", doctorName: "—",
      riskLevel: exam.confirmedRiskLevel, conclusion: exam.conclusion ?? "—", advice: exam.advice ?? "—",
      vitals: {
        bloodPressure: exam.vitals?.systolic != null && exam.vitals?.diastolic != null ? `${exam.vitals.systolic}/${exam.vitals.diastolic}` : "—",
        pulse: exam.vitals?.heartRate ?? null, temperature: exam.vitals?.temperatureC ?? null, bmi: exam.vitals?.bmi ?? null,
      },
      testResults: exam.labResults.map((test) => ({ name: test.name ?? "—", value: [test.value, test.unit].filter(Boolean).join(" ") || "—" })),
      prescriptions: exam.prescriptions.flatMap((rx) => rx.medicines.map((item) => ({
        name: item.name ?? item.code, directions: [item.dosage, item.instruction].filter(Boolean).join(" · "),
        duration: item.days == null ? "—" : `${item.days} ngày`,
      }))),
    })),
  };
}

interface DoctorPatientRecordsScreenProps {
  appointment: DoctorAppointment;
  initialView: DoctorRecordEntry;
  onBack: () => void;
  onCompleteExam: () => void;
}

function RiskBadge({ level }: { level: number | null }) {
  if (level == null) return <span>—</span>;
  const tone = level >= 3 ? "high" : level === 2 ? "watch" : "low";
  return <span className={`doctor-health-risk is-${tone}`}>Mức {level}</span>;
}

function ProfileHeader({ appointment }: { appointment: DoctorAppointment }) {
  const HEALTH_RECORD = useHistoryPresentation();
  return (
    <section className="doctor-health-person-card">
      <span className="doctor-health-avatar"><UserRound size={27} /></span>
      <div className="doctor-health-person-copy">
        <strong>{appointment.fullName}</strong>
        <span>{appointment.gender} · {appointment.age} tuổi · CCCD {appointment.maskedCccd}</span>
      </div>
      <div className="doctor-health-summary-chips">
        <span><strong>{HEALTH_RECORD.bloodType || "Chưa ghi nhận"}</strong><small>Nhóm máu</small></span>
        <span><strong>{HEALTH_RECORD.allergies[0]?.substance || "Chưa ghi nhận"}</strong><small>Dị ứng</small></span>
        <span><strong>{HEALTH_RECORD.chronicConditions[0]?.name || "Chưa ghi nhận"}</strong><small>Bệnh mạn tính</small></span>
      </div>
    </section>
  );
}

function PageHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const { stationName } = useOutletContext<DoctorLayoutContext>();
  return (
    <div className="doctor-health-page-heading">
      <div>
        <span className="doctor-section-eyebrow">HỒ SƠ SỨC KHỎE</span>
        <h2 className="doctor-page-title">{title}</h2>
        <p className="doctor-page-subtitle">{description}</p>
      </div>
      {stationName && <span className="doctor-health-location"><MapPin size={17} />{stationName}</span>}
    </div>
  );
}

function PatientProfile({
  appointment,
  onBack,
  onOpenHealthRecord,
  onStartVitals,
  hasSavedVitals,
  completedThrough,
  maxAccessibleStep,
  onStepSelect,
}: {
  appointment: DoctorAppointment;
  onBack: () => void;
  onOpenHealthRecord: () => void;
  onStartVitals: () => void;
  hasSavedVitals: boolean;
  completedThrough: number;
  maxAccessibleStep: number;
  onStepSelect: (step: number) => void;
}) {
  const HEALTH_RECORD = useHistoryPresentation();
  return (
    <div className="doctor-health-screen">
      <PageHeading title="Hồ sơ người dân" description="Kiểm tra thông tin người dân và lịch hẹn vừa tiếp nhận." />
      <DoctorWorkflowStepper currentStep={1} completedThrough={completedThrough} maxAccessibleStep={maxAccessibleStep} onStepSelect={onStepSelect} />
      {(HEALTH_RECORD.allergies.length > 0 || HEALTH_RECORD.chronicConditions.length > 0) && <div className="doctor-health-alerts" role="status">
        {HEALTH_RECORD.allergies.map((item) => <div className="doctor-health-alert is-severe" key={item.substance}><AlertTriangle size={19} /><div><strong>Dị ứng: {item.substance}</strong><span>{item.reaction}. Kiểm tra trước khi chỉ định thuốc.</span></div></div>)}
        {HEALTH_RECORD.chronicConditions.map((item) => <div className="doctor-health-alert is-condition" key={item.name}><HeartPulse size={19} /><div><strong>Bệnh mạn tính: {item.name}</strong><span>{item.status} từ {item.diagnosedAt}.</span></div></div>)}
      </div>}

      <div className="doctor-health-profile-grid">
        <section className="doctor-health-panel">
          <div className="doctor-health-panel-heading"><div><span className="doctor-section-eyebrow">THÔNG TIN CÁ NHÂN</span><h3>Người dân</h3></div><span className="doctor-health-panel-icon"><UserRound size={19} /></span></div>
          <dl className="doctor-health-detail-list">
            <div><dt>Họ và tên</dt><dd>{appointment.fullName}</dd></div>
            <div><dt>Ngày sinh</dt><dd>{appointment.dateOfBirth}</dd></div>
            <div><dt>Giới tính</dt><dd>{appointment.gender}</dd></div>
            <div><dt>Số CCCD</dt><dd>{appointment.maskedCccd}</dd></div>
            <div><dt>Đối tượng ưu tiên</dt><dd>{HEALTH_RECORD.priorityGroup || "Chưa ghi nhận"}</dd></div>
          </dl>
        </section>

        <section className="doctor-health-panel doctor-health-appointment-panel">
          <div className="doctor-health-panel-heading"><div><span className="doctor-section-eyebrow">LỊCH HẸN ĐÃ TIẾP NHẬN</span><h3>{appointment.packageName}</h3></div><span className="doctor-health-panel-icon"><CalendarDays size={19} /></span></div>
          <dl className="doctor-health-detail-list">
            <div><dt>Ngày khám</dt><dd>Hôm nay</dd></div>
            <div><dt>Khung giờ</dt><dd>{appointment.time} · Ca {appointment.slot.toLowerCase()}</dd></div>
            <div><dt>Trạng thái</dt><dd><span className="doctor-health-accepted"><CheckCircle2 size={15} /> Đã tiếp nhận</span></dd></div>
            <div><dt>Số thứ tự</dt><dd>{appointment.queueNumber ? `#${appointment.queueNumber}` : "Đã xác nhận"}</dd></div>
          </dl>
          <div className="doctor-health-package-includes"><strong>Thông tin gói khám</strong><span><CheckCircle2 size={15} />Thực hiện theo nội dung gói đã đăng ký.</span><small>Chi tiết chỉ định sẽ được bác sĩ ghi nhận trong phiếu khám.</small></div>
        </section>
      </div>

      <div className="doctor-health-profile-actions">
        <button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại tra cứu</button>
        <div>
          <button type="button" className="doctor-button doctor-button--secondary" onClick={onOpenHealthRecord}><FileText size={17} /> Xem Sổ sức khỏe</button>
          <button type="button" className="doctor-button doctor-button--primary" onClick={onStartVitals}><Activity size={17} /> {hasSavedVitals ? "Tiếp tục nhập sinh hiệu" : "Bắt đầu khám"}</button>
        </div>
      </div>
      {hasSavedVitals && <div className="doctor-vitals-save-message" role="status"><CheckCircle2 size={17} />Đã có bản nháp sinh hiệu.</div>}
    </div>
  );
}

function HealthRecord({
  appointment,
  activeTab,
  setActiveTab,
  onBack,
  backLabel,
  onOpenVisit,
}: {
  appointment: DoctorAppointment;
  activeTab: RecordTab;
  setActiveTab: (tab: RecordTab) => void;
  onBack: () => void;
  backLabel: string;
  onOpenVisit: (visit: DoctorHealthVisit) => void;
}) {
  return (
    <div className="doctor-health-screen">
      <PageHeading title="Sổ sức khỏe điện tử" description="Tiền sử, tiêm chủng và các lần khám đã được ghi nhận." />
      <ProfileHeader appointment={appointment} />
      <div className="doctor-health-record-panel">
        <div className="doctor-health-tab-list" role="tablist" aria-label="Các mục trong Sổ sức khỏe">
          {RECORD_TABS.map(({ id, label }) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? "is-active" : ""} onClick={() => setActiveTab(id)}>{label}</button>)}
        </div>
        {activeTab === "chronic" && <ChronicConditions />}
        {activeTab === "allergies" && <Allergies />}
        {activeTab === "vaccinations" && <Vaccinations />}
        {activeTab === "history" && <VisitHistory onOpenVisit={onOpenVisit} />}
      </div>
      <div className="doctor-health-record-footer"><span><Activity size={15} /> Thông tin được dùng để hỗ trợ bác sĩ đánh giá trong lần khám hiện tại.</span><button className="doctor-button doctor-button--secondary" type="button" onClick={onBack}><ArrowLeft size={16} /> {backLabel}</button></div>
    </div>
  );
}

function ChronicConditions() {
  const HEALTH_RECORD = useHistoryPresentation();
  return (
    <div className="doctor-health-table-wrap">
      <table className="doctor-health-table"><thead><tr><th>Bệnh mạn tính</th><th>Ghi nhận</th><th>Tình trạng</th><th>Nơi theo dõi</th></tr></thead>
        <tbody>{HEALTH_RECORD.chronicConditions.map((item) => <tr key={item.name}><td><strong>{item.name}</strong></td><td>{item.diagnosedAt}</td><td><span className="doctor-health-status-tag">{item.status}</span></td><td>{item.facility}</td></tr>)}</tbody>
      </table>
      {!HEALTH_RECORD.chronicConditions.length && <p className="doctor-health-no-data">Chưa ghi nhận bệnh mạn tính.</p>}
    </div>
  );
}

function Allergies() {
  const HEALTH_RECORD = useHistoryPresentation();
  return (
    <div className="doctor-health-table-wrap">
      <table className="doctor-health-table"><thead><tr><th>Tác nhân</th><th>Phản ứng</th><th>Mức độ</th><th>Ghi nhận</th></tr></thead>
        <tbody>{HEALTH_RECORD.allergies.map((item) => <tr key={item.substance}><td><strong>{item.substance}</strong></td><td>{item.reaction}</td><td><span className={`doctor-health-severity${item.severity === "Nặng" ? " is-severe" : ""}`}>{item.severity}</span></td><td>{item.recordedAt}</td></tr>)}</tbody>
      </table>
      {!HEALTH_RECORD.allergies.length && <p className="doctor-health-no-data">Chưa ghi nhận dị ứng.</p>}
      <div className="doctor-health-inline-alert"><AlertTriangle size={17} /><span>Luôn kiểm tra tiền sử dị ứng trước khi kê đơn hoặc chỉ định thuốc.</span></div>
    </div>
  );
}

function Vaccinations() {
  const HEALTH_RECORD = useHistoryPresentation();
  return (
    <div className="doctor-health-table-wrap">
      <table className="doctor-health-table"><thead><tr><th>Vắc-xin</th><th>Mũi tiêm</th><th>Ngày tiêm</th><th>Nơi tiêm</th></tr></thead>
        <tbody>{HEALTH_RECORD.vaccinations.map((item) => <tr key={`${item.vaccine}-${item.date}`}><td><strong>{item.vaccine}</strong></td><td>{item.dose}</td><td>{item.date}</td><td>{item.facility}</td></tr>)}</tbody>
      </table>
      {!HEALTH_RECORD.vaccinations.length && <p className="doctor-health-no-data"><Syringe size={17} /> Chưa ghi nhận tiêm chủng.</p>}
    </div>
  );
}

function VisitHistory({ onOpenVisit }: { onOpenVisit: (visit: DoctorHealthVisit) => void }) {
  const { visits: HEALTH_VISITS } = useHistoryPresentation();
  return (
    <div className="doctor-health-table-wrap">
      <table className="doctor-health-table doctor-health-history-table"><thead><tr><th>Ngày khám</th><th>Gói khám</th><th>Bác sĩ</th><th>Mức nguy cơ</th><th><span className="doctor-visually-hidden">Thao tác</span></th></tr></thead>
        <tbody>{HEALTH_VISITS.map((visit) => <tr key={visit.id}><td><strong>{visit.date}</strong></td><td>{visit.packageName}</td><td>{visit.doctorName}</td><td><RiskBadge level={visit.riskLevel} /></td><td><button type="button" className="doctor-health-view-button" onClick={() => onOpenVisit(visit)}>Xem <ChevronRight size={16} /></button></td></tr>)}</tbody>
      </table>
      {!HEALTH_VISITS.length && <p className="doctor-health-no-data">Chưa có lịch sử khám được ghi nhận.</p>}
      {HEALTH_VISITS.length > 0 && <p className="doctor-health-history-caption">Sắp xếp theo lần khám mới nhất.</p>}
    </div>
  );
}

function VisitDetail({ appointment, visit, onBack }: { appointment: DoctorAppointment; visit: DoctorHealthVisit; onBack: () => void }) {
  const vitalItems = [
    { label: "Huyết áp", value: visit.vitals.bloodPressure },
    { label: "Mạch", value: visit.vitals.pulse == null ? "—" : `${visit.vitals.pulse} lần/phút` },
    { label: "Nhiệt độ", value: visit.vitals.temperature == null ? "—" : `${visit.vitals.temperature}°C` },
    { label: "BMI", value: visit.vitals.bmi ?? "—" },
  ];
  return (
    <div className="doctor-health-screen">
      <PageHeading title="Chi tiết lần khám" description="Thông tin sinh hiệu, kết luận và hướng xử trí đã ghi nhận." />
      <ProfileHeader appointment={appointment} />
      <article className="doctor-health-visit-detail">
        <div className="doctor-health-visit-detail-head"><div><span className="doctor-section-eyebrow">LẦN KHÁM {visit.id}</span><h3>{visit.packageName}</h3><p><CalendarDays size={15} />{visit.date}<span>·</span><UserRound size={15} />Bác sĩ {visit.doctorName}</p></div><RiskBadge level={visit.riskLevel} /></div>
        <section className="doctor-health-detail-section"><h4><Activity size={17} /> Sinh hiệu</h4><div className="doctor-health-vitals-grid">{vitalItems.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong></div>)}</div></section>
        <section className="doctor-health-detail-section"><h4><Droplets size={17} /> Cận lâm sàng</h4>{visit.testResults.length ? <div className="doctor-health-lab-list">{visit.testResults.map((result) => <div key={result.name}><span>{result.name}</span><strong>{result.value}</strong></div>)}</div> : <p className="doctor-health-no-data">Không ghi nhận kết quả cận lâm sàng trong lần khám này.</p>}</section>
        <section className="doctor-health-conclusion"><h4><ClipboardList size={17} /> Chẩn đoán và kết luận</h4><p>{visit.conclusion}</p></section>
        <section className="doctor-health-detail-section"><h4><HeartPulse size={17} /> Tư vấn</h4><p>{visit.advice}</p></section>
        <section className="doctor-health-detail-section"><h4><Pill size={17} /> Đơn thuốc</h4>{visit.prescriptions.length ? <div className="doctor-health-prescriptions">{visit.prescriptions.map((medication) => <div key={medication.name}><strong>{medication.name}</strong><span>{medication.directions} · {medication.duration}</span></div>)}</div> : <p className="doctor-health-no-data">Không có đơn thuốc được ghi nhận.</p>}</section>
      </article>
      <div className="doctor-health-profile-actions"><button type="button" className="doctor-button doctor-button--secondary" onClick={onBack}><ArrowLeft size={16} /> Quay lại lịch sử khám</button></div>
    </div>
  );
}

export default function DoctorPatientRecordsScreen({ appointment, initialView, onBack, onCompleteExam }: DoctorPatientRecordsScreenProps) {
  const [loaded, setLoaded] = useState<{ exam: DoctorExamDetail; history: PatientHistory }>();
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const code = appointment.examCode;
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    void Promise.all([doctorApi.exam(code, controller.signal), doctorApi.history(code, controller.signal)])
      .then(([exam, history]) => { if (!controller.signal.aborted) setLoaded({ exam, history }); })
      .catch((reason) => { if (!controller.signal.aborted) setLoadError(doctorRequestError(reason, "Không tải được phiếu khám.")); });
    return () => controller.abort();
  }, [attempt, code]);

  if (!loaded || !code) return <section className="doctor-health-screen">
    {loadError || !code ? <p role="alert">{loadError || "Lịch hẹn chưa có phiếu khám."}</p> : <p role="status">Đang tải phiếu khám…</p>}
    {loadError && <button type="button" onClick={() => { setLoadError(""); setAttempt((value) => value + 1); }}>Tải lại</button>}
    <button className="doctor-button doctor-button--secondary" type="button" onClick={onBack}>Quay lại tiếp nhận</button>
  </section>;

  return <HistoryContext.Provider value={loaded.history}>
    <DoctorEncounter key={code} code={code} initial={loaded.exam} initialView={initialView} appointment={appointment} onBack={onBack} onCompleteExam={onCompleteExam} />
  </HistoryContext.Provider>;
}

function initialVitals(exam: DoctorExamDetail): DoctorVitalsDraft {
  const saved = exam.vitals;
  const indicationResults: NonNullable<DoctorVitalsDraft["indicationResults"]> = {};
  for (const { maChiDinh, fieldCode, value } of exam.labResults) {
    if (maChiDinh && fieldCode && exam.indications.some((item) => item.maChiDinh === maChiDinh
      && item.fields.some(({ code }) => code === fieldCode))) {
      (indicationResults[maChiDinh] ??= {})[fieldCode] = value ?? "";
    }
  }
  return saved ? {
    heightCm: String(saved.heightCm ?? ""), weightKg: String(saved.weightKg ?? ""), waistCm: String(saved.waistCm ?? ""),
    systolic: String(saved.systolic ?? ""), diastolic: String(saved.diastolic ?? ""), pulse: String(saved.heartRate ?? ""),
    temperatureC: String(saved.temperatureC ?? ""), indicationResults,
  } : { ...createEmptyDoctorVitalsDraft(), indicationResults };
}

function hasSavedMeasurements(exam: DoctorExamDetail): boolean {
  const saved = exam.vitals;
  const hasVital = Boolean(
    saved && (
      saved.heightCm != null || saved.weightKg != null || saved.waistCm != null
      || saved.systolic != null || saved.diastolic != null || saved.heartRate != null || saved.temperatureC != null
    ),
  );
  return hasVital || exam.labResults.length > 0;
}

function hasSavedConclusion(exam: DoctorExamDetail): boolean {
  return !exam.conclusionDraft && exam.exam.riskLevel != null && Boolean(exam.conclusion?.trim());
}

function resolveResumeView(exam: DoctorExamDetail, initialView: DoctorRecordEntry): RecordView {
  if (initialView === "vitals") return "vitals";
  if (hasSavedConclusion(exam) && (exam.prescription || exam.referral)) return "completion";
  if (exam.conclusionDraft || hasSavedConclusion(exam) || hasSavedMeasurements(exam)) return "conclusion";
  return "profile";
}

function confirmedConclusion(exam: DoctorExamDetail): DoctorConclusionDraft {
  return {
    riskLevel: exam.exam.riskLevel,
    adjustmentReason: exam.adjustmentReason ?? "",
    conclusion: exam.conclusion ?? "",
  };
}

function editableConclusion(exam: DoctorExamDetail): DoctorConclusionDraft {
  const draft = exam.conclusionDraft;
  return draft ? { ...draft, adjustmentReason: draft.adjustmentReason ?? "" } : confirmedConclusion(exam);
}

function DoctorEncounter({ appointment, initialView, onBack, onCompleteExam, code, initial }:
  DoctorPatientRecordsScreenProps & { code: string; initial: DoctorExamDetail }) {
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ message: string; view: RecordView } | null>(null);
  const [exam, setExam] = useState(initial);
  const [view, setView] = useState<RecordView>(() => resolveResumeView(initial, initialView));
  const [activeTab, setActiveTab] = useState<RecordTab>("chronic");
  const [selectedVisit, setSelectedVisit] = useState<DoctorHealthVisit | null>(null);
  const [vitalsDraft, setVitalsDraft] = useState<DoctorVitalsDraft>(() => initialVitals(initial));
  const [conclusionDraft, setConclusionDraft] = useState(() => editableConclusion(initial));
  const [referralDraft, setReferralDraft] = useState<DoctorReferralDraft>(() => initial.referral ? {
    receivingFacility: initial.referral.receivingFacility ?? "", referralReason: initial.referral.referralReason,
    medicalHistory: initial.referral.medicalHistory ?? "", clinicalProgress: initial.referral.clinicalProgress ?? "",
  } : createEmptyDoctorReferralDraft());
  const [prescriptionDraft, setPrescriptionDraft] = useState<DoctorPrescriptionDraft>(() => initial.prescription ? {
    instructions: initial.prescription.advice ?? "",
    items: initial.prescription.medicines.map((item) => ({
      id: item.code, medicineCode: item.code, medicineName: item.name ?? item.code, unit: item.unit ?? "",
      quantity: String(item.quantity ?? ""), dosage: item.dosage ?? "", usage: item.instruction ?? "", days: String(item.days ?? ""),
    })),
  } : createEmptyDoctorPrescriptionDraft());
  const prescriptionConfirmed = Boolean(exam.prescription);
  const [completionDraft, setCompletionDraft] = useState<DoctorExamCompletionDraft>({
    advice: "",
    followUpScheduled: false,
    followUpDate: "",
    followUpTime: "",
    noPrescription: false,
    noReferral: false,
    confirmed: false,
  });
  const [completionReturnView, setCompletionReturnView] = useState<RecordView>(() => (
    initial.referral ? "referral-result" : initial.prescription ? "prescription-result" : "conclusion"
  ));
  const [healthRecordReturnView, setHealthRecordReturnView] = useState<RecordView>("profile");
  const currentVisit = selectedVisit;
  const measurementsSaved = hasSavedMeasurements(exam);
  const conclusionSaved = hasSavedConclusion(exam);
  const completedThrough = conclusionSaved ? (exam.prescription || exam.referral ? 4 : 3) : measurementsSaved ? 2 : 1;
  const canReviewConclusion = measurementsSaved || Boolean(exam.conclusionDraft);
  const maxAccessibleStep = conclusionSaved ? 5 : canReviewConclusion ? 3 : 2;
  const navigateToStep = (step: number) => {
    if (pending) return;
    if (step === 1) {
      setView("profile");
    } else if (step === 2) {
      setView("vitals");
    } else if (step === 3 && canReviewConclusion) {
      setView("conclusion");
    } else if (step === 4 && conclusionSaved) {
      if (exam.prescription) setView("prescription-result");
      else if (exam.referral) setView("referral-result");
      else setView("prescription");
    } else if (step === 5 && conclusionSaved) {
      setCompletionReturnView(
        exam.referral ? "referral-result" : exam.prescription ? "prescription-result" : "conclusion",
      );
      setView("completion");
    }
  };
  // A save error belongs to the step where it happened and disappears when the doctor moves to another step.
  const error = failure && failure.view === view ? failure.message : "";
  const setError = (message: string) => setFailure(message ? { message, view } : null);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const save = async (request: () => Promise<void>) => {
    if (saving.current) return false;
    saving.current = true;
    setPending(true);
    setError("");
    try {
      await request();
      return true;
    } catch (reason) {
      setError(doctorRequestError(reason, "Không lưu được phiếu khám. Vui lòng thử lại."));
      return false;
    } finally {
      saving.current = false;
      setPending(false);
    }
  };

  const saveVitals = () => save(async () => {
    const result = await doctorApi.saveVitals(code, vitalsDraft);
    setExam(result);
    setVitalsDraft(initialVitals(result));
    setConclusionDraft(editableConclusion(result));
  });

  const applyConclusionResult = (result: DoctorExamDetail) => {
    setExam(result);
    setConclusionDraft(editableConclusion(result));
  };
  const saveConclusion = () => save(async () => applyConclusionResult(await doctorApi.saveConclusion(code, conclusionDraft)));
  const saveConclusionDraft = () => save(async () => applyConclusionResult(await doctorApi.saveConclusionDraft(code, conclusionDraft)));

  const openHealthRecord = (returnView: RecordView) => {
    setHealthRecordReturnView(returnView);
    setActiveTab("chronic");
    setView("health-record");
  };

  function currentStep() {
  if (view === "profile") {
    return (
      <PatientProfile
        appointment={appointment}
        onBack={onBack}
        onOpenHealthRecord={() => openHealthRecord("profile")}
        onStartVitals={() => setView("vitals")}
        hasSavedVitals={measurementsSaved}
        completedThrough={completedThrough}
        maxAccessibleStep={maxAccessibleStep}
        onStepSelect={navigateToStep}
      />
    );
  }
  if (view === "vitals") {
    return (
      <DoctorVitalsScreen
        appointment={appointment}
        indications={exam.indications}
        labResults={exam.labResults}
        draft={vitalsDraft}
        completedThrough={completedThrough}
        maxAccessibleStep={maxAccessibleStep}
        onStepSelect={navigateToStep}
        onDraftChange={setVitalsDraft}
        onBack={() => setView("profile")}
        onViewHealthRecord={() => openHealthRecord("vitals")}
        onSave={saveVitals}
        onContinue={() => setView("conclusion")}
      />
    );
  }
  if (view === "conclusion") {
    return (
      <DoctorConclusionScreen
        appointment={appointment}
        vitals={vitalsDraft}
        labResults={exam.labResults}
        draft={conclusionDraft}
        hasSavedDraft={Boolean(exam.conclusionDraft)}
        suggestedRiskLevel={exam.suggestedRiskLevel}
        completedThrough={completedThrough}
        maxAccessibleStep={maxAccessibleStep}
        onStepSelect={navigateToStep}
        onDraftChange={setConclusionDraft}
        onBack={() => setView("vitals")}
        onSave={saveConclusion}
        onSaveDraft={saveConclusionDraft}
        onViewHealthRecord={() => openHealthRecord("conclusion")}
        onOpenPrescription={() => setView(prescriptionConfirmed ? "prescription-result" : "prescription")}
        onOpenReferral={() => setView(exam.referral ? "referral-result" : "referral")}
        onFinish={() => { setCompletionReturnView("conclusion"); setView("completion"); }}
      />
    );
  }
  if (view === "prescription" || view === "prescription-result") {
    return (
      <DoctorPrescriptionScreen
        appointment={appointment}
        draft={prescriptionDraft}
        confirmed={view === "prescription-result"}
        completedThrough={completedThrough}
        maxAccessibleStep={maxAccessibleStep}
        onStepSelect={navigateToStep}
        onDraftChange={setPrescriptionDraft}
        onBack={() => setView("conclusion")}
        onViewHealthRecord={() => openHealthRecord(view)}
        onConfirm={() => void save(async () => {
          setExam(await doctorApi.savePrescription(code, prescriptionDraft));
          setView("prescription-result");
        })}
        onOpenReferral={() => setView(exam.referral ? "referral-result" : "referral")}
        onCompleteExam={() => { setCompletionReturnView("prescription-result"); setView("completion"); }}
      />
    );
  }
  if (view === "referral" || view === "referral-result") {
    return (
      <DoctorReferralScreen
        appointment={appointment}
        vitals={vitalsDraft}
        labResults={exam.labResults}
        conclusion={confirmedConclusion(exam)}
        draft={referralDraft}
        sent={view === "referral-result"}
        completedThrough={completedThrough}
        maxAccessibleStep={maxAccessibleStep}
        onStepSelect={navigateToStep}
        onDraftChange={setReferralDraft}
        onBack={() => setView("conclusion")}
        onViewHealthRecord={() => openHealthRecord(view)}
        onSend={() => void save(async () => {
          const referral = await doctorApi.saveReferral(code, referralDraft);
          setExam((current) => ({ ...current, referral }));
          setView("referral-result");
        })}
        onCompleteExam={() => { setCompletionReturnView("referral-result"); setView("completion"); }}
      />
    );
  }
  if (view === "completion") {
    return (
      <Suspense fallback={null}>
        <DoctorExamCompletionScreen
          appointment={appointment}
          vitals={vitalsDraft}
          labResults={exam.labResults}
          conclusion={confirmedConclusion(exam)}
          prescription={prescriptionDraft}
          prescriptionConfirmed={prescriptionConfirmed}
          referral={exam.referral}
          draft={completionDraft}
          completedThrough={completedThrough}
          maxAccessibleStep={maxAccessibleStep}
          onStepSelect={navigateToStep}
          onDraftChange={setCompletionDraft}
          onViewHealthRecord={() => openHealthRecord("completion")}
          onBack={() => setView(completionReturnView)}
          onFinish={() => void save(async () => { await doctorApi.complete(code, completionDraft); onCompleteExam(); })}
        />
      </Suspense>
    );
  }
  if (view === "visit-detail" && currentVisit) {
    return <VisitDetail appointment={appointment} visit={currentVisit} onBack={() => { setView("health-record"); setActiveTab("history"); }} />;
  }
  return (
    <HealthRecord
      appointment={appointment}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onBack={() => setView(healthRecordReturnView)}
      backLabel={healthRecordReturnView === "profile" ? "Về hồ sơ người dân" : "Quay lại bước đang làm"}
      onOpenVisit={(visit) => { setSelectedVisit(visit); setView("visit-detail"); }}
    />
  );
  }
  return <>
    {(pending || error) && <div className="doctor-encounter-feedback">
      {pending && <p className="doctor-encounter-feedback-saving" role="status"><Loader2 size={17} aria-hidden="true" />Đang lưu phiếu khám…</p>}
      {!pending && error && <div className="doctor-encounter-feedback-error" role="alert">
        <AlertTriangle size={20} aria-hidden="true" />
        <div><strong>Chưa lưu được</strong><p>{error}</p></div>
        <button type="button" aria-label="Đóng thông báo lỗi" onClick={() => setError("")}><X size={16} aria-hidden="true" /></button>
      </div>}
    </div>}
    <fieldset className="doctor-encounter-step" disabled={pending}>{currentStep()}</fieldset>
  </>;
}
