import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  FileText,
  HeartPulse,
  Pill,
  Printer,
  Search,
  ShieldAlert,
  Syringe,
  X,
} from "lucide-react";
import { displayDate } from "../../citizen/uc07_view_electronic_health_record/health-record/healthRecord";
import DoctorRecordPagination from "../components/DoctorRecordPagination";
import { examStatusLabel, presentExam, type DoctorExamRecord } from "../data/doctorExamRecordsData";
import { REFERRAL_STATUS_LABELS } from "../data/doctorReferralsData";
import { doctorApi, doctorRequestError, type DoctorExamSummary } from "../services/doctorApi";
import { useDoctorRecordPage } from "../services/useDoctorRecordPage";
import "./DoctorExamRecordsPage.css";

type RecordFilter = "all" | "DANG_KHAM" | "HOAN_TAT";

const FILTERS: Array<{ id: RecordFilter; label: string }> = [
  { id: "all", label: "Tất cả phiếu" },
  { id: "DANG_KHAM", label: "Đang khám" },
  { id: "HOAN_TAT", label: "Đã hoàn tất" },
];

function RiskBadge({ level }: { level: DoctorExamRecord["riskLevel"] }) {
  if (level == null) return <EmptyValue>Chưa đánh giá</EmptyValue>;
  return <span className={`doctor-record-risk risk-${level}`}>Mức {level}{level >= 3 ? " · Cao" : ""}</span>;
}

function EmptyValue({ children = "Chưa có dữ liệu" }: { children?: string }) {
  return <span className="doctor-record-empty-value">{children}</span>;
}

function RecordsList({ onOpen }: { onOpen: (record: DoctorExamSummary) => void }) {
  const { page, result, error, goToPage } = useDoctorRecordPage(doctorApi.exams);
  const [filter, setFilter] = useState<RecordFilter>("all");
  const [search, setSearch] = useState("");

  const query = search.trim().toLocaleLowerCase("vi-VN");
  const records = (result?.content ?? []).filter((record) =>
    (filter === "all" || record.status === filter) &&
    [record.code, record.patientName].some((value) => value?.toLocaleLowerCase("vi-VN").includes(query)));

  return (
    <section className="doctor-records-page">
      <header className="doctor-records-intro">
        <div>
          <h1 className="doctor-page-title">Phiếu khám đã lập</h1>
        </div>
        <div className="doctor-records-summary"><ClipboardList size={19} /><span><strong>{result?.totalElements ?? "—"}</strong> phiếu đã lập</span></div>
      </header>

      <section className="doctor-records-card" aria-label="Danh sách phiếu khám">
        <div className="doctor-records-toolbar">
          <label className="doctor-records-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm tên người dân hoặc mã phiếu trên trang này"
              placeholder="Tìm theo tên hoặc mã phiếu trên trang"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="doctor-records-filters" aria-label="Lọc phiếu khám">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`doctor-record-filter${filter === item.id ? " is-active" : ""}`}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="doctor-records-empty" role="alert">{error}</div>}
        {!result && !error && <div className="doctor-records-empty" role="status">Đang tải phiếu khám…</div>}
        {result && (records.length ? (
          <div className="doctor-records-table-wrap">
            <table className="doctor-records-table">
              <thead>
                <tr>
                  <th scope="col">Mã phiếu</th>
                  <th scope="col">Ngày khám</th>
                  <th scope="col">Người dân</th>
                  <th scope="col">Mã gói khám</th>
                  <th scope="col">Nguy cơ</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col"><span className="visually-hidden">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.code}>
                    <td><span className="doctor-record-code">{record.code}</span></td>
                    <td><span className="doctor-record-date">{displayDate(record.examinedAt)}</span></td>
                    <td>{record.patientName || "—"}</td>
                    <td>{record.packageCode || "—"}</td>
                    <td><RiskBadge level={record.riskLevel} /></td>
                    <td>{examStatusLabel(record.status)}</td>
                    <td>
                      <button className="doctor-record-view-button" type="button" onClick={() => onOpen(record)}>
                        Xem phiếu <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="doctor-records-empty">
            <Search size={28} aria-hidden="true" />
            <strong>{result.totalElements ? "Không có phiếu phù hợp trên trang này" : "Chưa có phiếu khám được lập"}</strong>
            {(search || filter !== "all") && <button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button>}
          </div>
        ))}
        <DoctorRecordPagination page={page} totalPages={result?.totalPages ?? 0} onPageChange={goToPage} />
      </section>
    </section>
  );
}

function PatientHealthDialog({ record, onClose }: { record: DoctorExamRecord; onClose: () => void }) {
  return (
    <div className="doctor-health-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="doctor-health-dialog" role="dialog" aria-modal="true" aria-labelledby="doctor-health-dialog-title">
        <header>
          <div><span className="doctor-section-eyebrow">SỔ SỨC KHỎE</span><h2 id="doctor-health-dialog-title">{record.patient.fullName}</h2></div>
          <button type="button" className="doctor-health-dialog-close" onClick={onClose} aria-label="Đóng sổ sức khỏe"><X size={20} /></button>
        </header>
        <div className="doctor-health-dialog-grid">
          <section><h3><HeartPulse size={17} />Nhóm máu</h3><p>{record.bloodType}</p></section>
          <section><h3><ShieldAlert size={17} />Dị ứng</h3>{record.allergies.length ? <ul>{record.allergies.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Chưa ghi nhận</p>}</section>
          <section><h3><Activity size={17} />Bệnh mạn tính</h3>{record.chronicConditions.length ? <ul>{record.chronicConditions.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Chưa ghi nhận</p>}</section>
          <section><h3><Syringe size={17} />Tiêm chủng</h3>{record.vaccinations.length ? <ul>{record.vaccinations.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Chưa ghi nhận</p>}</section>
        </div>
        <footer><button type="button" className="doctor-record-secondary-button" onClick={onClose}>Đóng</button></footer>
      </section>
    </div>
  );
}

function RecordDetail({ record, onBack }: { record: DoctorExamRecord; onBack: () => void }) {
  const [showHealth, setShowHealth] = useState(false);
  const { prescription, referral } = record;

  return (
    <section className="doctor-records-page doctor-record-detail-page">
      <div className="doctor-record-detail-topline">
        <button className="doctor-record-back-link" type="button" onClick={onBack}><ArrowLeft size={17} />Danh sách phiếu khám</button>
        <button className="doctor-record-secondary-button doctor-record-print-button" type="button" onClick={() => window.print()}><Printer size={17} />In hoặc lưu PDF</button>
      </div>

      <header className="doctor-record-detail-heading">
        <div><span className="doctor-section-eyebrow">CHI TIẾT PHIẾU KHÁM</span><h2 className="doctor-page-title">{record.id}</h2><p className="doctor-page-subtitle">Ngày khám {record.date}</p></div>
        <RiskBadge level={record.riskLevel} />
      </header>

      <section className="doctor-record-person-card">
        <span className="doctor-record-person-icon"><HeartPulse size={24} aria-hidden="true" /></span>
        <div className="doctor-record-person-main"><strong>{record.patient.fullName}</strong><span>{record.patient.description}</span></div>
        <div className="doctor-record-person-chips">
          <span><strong>{record.bloodType}</strong><small>Nhóm máu</small></span>
          <span className={record.allergies.length ? "is-warning" : ""}><strong>{record.allergies.length ? "Có dị ứng" : "Chưa ghi nhận"}</strong><small>Dị ứng</small></span>
          <span><strong>{record.riskLevel == null ? "Chưa đánh giá" : `Mức ${record.riskLevel}`}</strong><small>Nguy cơ</small></span>
        </div>
      </section>

      <div className="doctor-record-detail-grid">
        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon"><ClipboardList size={19} /></span><h3>Thông tin phiếu</h3></div>
          <dl className="doctor-record-facts">
            <div><dt>Ngày khám</dt><dd>{record.date}</dd></div>
            <div><dt>Mã gói khám</dt><dd>{record.packageName}</dd></div>
            <div><dt>Trạng thái</dt><dd>{examStatusLabel(record.status)}</dd></div>
          </dl>
        </section>

        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-blue"><Activity size={19} /></span><h3>Sinh hiệu và cận lâm sàng</h3></div>
          <div className="doctor-record-vitals-grid">
            {record.vitals.map((item) => <div className="doctor-record-vital" key={item.label}><span>{item.label}</span><strong>{item.value}</strong>{item.assessment && <small>{item.assessment}</small>}</div>)}
          </div>
          {record.labResults.length > 0 && (
            <div className="doctor-record-labs">
              <h4>Kết quả cận lâm sàng</h4>
              <div className="doctor-record-labs-table">
                {record.labResults.map((item) => <div className="doctor-record-lab-row" key={item.name}><strong>{item.name}</strong><span>{item.value} {item.unit}</span><em>{item.assessment || "Đã có kết quả"}</em></div>)}
              </div>
            </div>
          )}
        </section>

        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-violet"><FileText size={19} /></span><h3>Kết luận và tư vấn</h3></div>
          <dl className="doctor-record-facts doctor-record-facts--stacked">
            <div><dt>Chẩn đoán / Kết luận</dt><dd>{record.diagnosis}</dd></div>
            <div><dt>Tư vấn lối sống</dt><dd>{record.advice}</dd></div>
            <div><dt>Lịch tái khám</dt><dd>{record.followUp ? <>{[record.followUp.date, record.followUp.time].filter(Boolean).join(" · ")}{record.followUp.note && <small>{record.followUp.note}</small>}</> : <EmptyValue>Không hẹn tái khám</EmptyValue>}</dd></div>
          </dl>
        </section>

        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-mint"><Pill size={19} /></span><h3>Đơn thuốc BHYT</h3></div>
          {prescription ? (
            <div className="doctor-record-prescriptions">
              {prescription.medicines.map((item) => {
                const quantity = item.quantity == null
                  ? "Chưa ghi nhận"
                  : [String(item.quantity), item.unit?.trim()].filter(Boolean).join(" ");

                return (
                  <article key={item.code}>
                    <strong>{item.name || item.code}</strong>
                    <span>Số lượng <strong>{quantity}</strong></span>
                    <span>{item.dosage || "—"} · {item.instruction || "—"} · {item.days == null ? "—" : `${item.days} ngày`}</span>
                  </article>
                );
              })}
              {!prescription.medicines.length && <div className="doctor-record-no-data">Đơn thuốc chưa có mục thuốc.</div>}
              <p className="doctor-record-prescription-advice">
                <strong>Lời dặn</strong>
                <span>{prescription.advice?.trim() || "Chưa ghi nhận"}</span>
              </p>
            </div>
          ) : <div className="doctor-record-no-data">Phiếu khám này không có đơn thuốc.</div>}
        </section>

        <section className="doctor-record-detail-card doctor-record-referral-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-amber"><ArrowRight size={19} /></span><h3>Hồ sơ chuyển tuyến</h3></div>
          {referral ? (
            <dl className="doctor-record-facts doctor-record-facts--stacked">
              <div><dt>Mã hồ sơ</dt><dd>{referral.code}</dd></div>
              <div><dt>Bệnh viện tiếp nhận</dt><dd>{referral.receivingFacility || "—"}</dd></div>
              <div><dt>Hiệu lực đến</dt><dd>{displayDate(referral.validUntil)}</dd></div>
              <div><dt>Trạng thái gửi</dt><dd>{REFERRAL_STATUS_LABELS[referral.sendStatus] ?? "Chưa ghi nhận"}</dd></div>
              <div><dt>Lý do chuyển tuyến</dt><dd>{referral.referralReason || "—"}</dd></div>
              <div>
                <dt>Tóm tắt bệnh sử</dt>
                <dd className="doctor-record-referral-note">{referral.medicalHistory?.trim() || "Chưa ghi nhận"}</dd>
              </div>
              <div>
                <dt>Diễn biến lâm sàng</dt>
                <dd className="doctor-record-referral-note">{referral.clinicalProgress?.trim() || "Chưa ghi nhận"}</dd>
              </div>
            </dl>
          ) : <div className="doctor-record-no-data">Không lập hồ sơ chuyển tuyến cho lượt khám này.</div>}
        </section>
      </div>

      <div className="doctor-record-detail-actions">
        <button className="doctor-record-secondary-button" type="button" onClick={onBack}><ArrowLeft size={17} />Về danh sách phiếu</button>
        <button className="doctor-record-primary-button" type="button" onClick={() => setShowHealth(true)}><HeartPulse size={17} />Xem sổ sức khỏe</button>
      </div>

      {showHealth && <PatientHealthDialog record={record} onClose={() => setShowHealth(false)} />}
    </section>
  );
}

function SelectedExam({ selected, onBack }: { selected: DoctorExamSummary; onBack: () => void }) {
  const [record, setRecord] = useState<DoctorExamRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      doctorApi.exam(selected.code, signal),
      selected.patientId ? doctorApi.history(selected.code, signal) : null,
    ]).then(([exam, history]) => {
      if (!signal.aborted) setRecord(presentExam(exam, history));
    }).catch((reason: unknown) => {
      if (!signal.aborted) setError(doctorRequestError(reason, "Không tải được chi tiết phiếu khám."));
    });
    return () => controller.abort();
  }, [selected]);

  if (record) return <RecordDetail record={record} onBack={onBack} />;
  return (
    <section className="doctor-records-empty">
      <p role={error ? "alert" : "status"}>{error || "Đang tải chi tiết phiếu khám…"}</p>
      <button type="button" onClick={onBack}>Về danh sách phiếu</button>
    </section>
  );
}

export default function DoctorExamRecordsPage() {
  const [selected, setSelected] = useState<DoctorExamSummary | null>(null);
  return selected
    ? <SelectedExam key={selected.code} selected={selected} onBack={() => setSelected(null)} />
    : <RecordsList onOpen={setSelected} />;
}
