import { useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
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
import type { DoctorExamRecord } from "../data/doctorExamRecordsData";
import "./DoctorExamRecordsPage.css";

type RecordFilter = "all" | "prescription" | "referral" | "follow-up";
const DOCTOR_EXAM_RECORDS: DoctorExamRecord[] = [];

const FILTERS: Array<{ id: RecordFilter; label: string }> = [
  { id: "all", label: "Tất cả phiếu" },
  { id: "prescription", label: "Có đơn thuốc" },
  { id: "referral", label: "Có chuyển tuyến" },
  { id: "follow-up", label: "Có lịch tái khám" },
];

function RiskBadge({ level }: { level: DoctorExamRecord["riskLevel"] }) {
  return <span className={`doctor-record-risk risk-${level}`}>Mức {level}{level >= 3 ? " · Cao" : ""}</span>;
}

function EmptyValue({ children = "Chưa có dữ liệu" }: { children?: string }) {
  return <span className="doctor-record-empty-value">{children}</span>;
}

function RecordsList({ onOpen }: { onOpen: (record: DoctorExamRecord) => void }) {
  const [filter, setFilter] = useState<RecordFilter>("all");
  const [search, setSearch] = useState("");

  const records = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi-VN");
    return DOCTOR_EXAM_RECORDS.filter((record) => {
      const matchesFilter = filter === "all"
        || (filter === "prescription" && record.prescriptions.length > 0)
        || (filter === "referral" && Boolean(record.referral))
        || (filter === "follow-up" && Boolean(record.followUp));
      const matchesQuery = !query
        || record.id.toLocaleLowerCase("vi-VN").includes(query)
        || record.patient.fullName.toLocaleLowerCase("vi-VN").includes(query)
        || record.patient.maskedCccd.toLocaleLowerCase("vi-VN").includes(query);
      return matchesFilter && matchesQuery;
    });
  }, [filter, search]);

  return (
    <section className="doctor-records-page">
      <header className="doctor-records-intro">
        <div>
          <span className="doctor-section-eyebrow">HỒ SƠ KHÁM</span>
          <h2 className="doctor-page-title">Phiếu khám đã lập</h2>
          <p className="doctor-page-subtitle">Tra cứu và xem lại các phiếu khám đã hoàn tất.</p>
        </div>
        <div className="doctor-records-summary"><ClipboardList size={19} /><span><strong>{records.length}</strong> phiếu phù hợp</span></div>
      </header>

      <section className="doctor-records-card" aria-label="Danh sách phiếu khám">
        <div className="doctor-records-toolbar">
          <label className="doctor-records-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm theo tên, CCCD hoặc mã phiếu"
              placeholder="Tìm tên người dân, CCCD hoặc mã phiếu"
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

        {records.length ? (
          <div className="doctor-records-table-wrap">
            <table className="doctor-records-table">
              <thead>
                <tr>
                  <th scope="col">Mã phiếu</th>
                  <th scope="col">Ngày khám</th>
                  <th scope="col">Người dân</th>
                  <th scope="col">Gói khám</th>
                  <th scope="col">Nguy cơ</th>
                  <th scope="col">Thông tin xử trí</th>
                  <th scope="col"><span className="visually-hidden">Thao tác</span></th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td><span className="doctor-record-code">{record.id}</span></td>
                    <td><span className="doctor-record-date">{record.date}</span></td>
                    <td>
                      <div className="doctor-record-patient">
                        <strong>{record.patient.fullName}</strong>
                        <span>{record.patient.gender} · {record.patient.age} tuổi · CCCD {record.patient.maskedCccd}</span>
                      </div>
                    </td>
                    <td>{record.packageName}</td>
                    <td><RiskBadge level={record.riskLevel} /></td>
                    <td>
                      <div className="doctor-record-processing">
                        {record.prescriptions.length > 0 && <span className="doctor-record-processing-item"><Pill size={14} aria-hidden="true" />Đơn thuốc</span>}
                        {record.referral && <span className="doctor-record-processing-item"><ArrowRight size={14} aria-hidden="true" />Chuyển tuyến</span>}
                        {record.followUp && <span className="doctor-record-processing-item"><CalendarDays size={14} aria-hidden="true" />Tái khám</span>}
                        {!record.prescriptions.length && !record.referral && !record.followUp && <span className="doctor-record-no-processing">Không có</span>}
                      </div>
                    </td>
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
            <strong>{DOCTOR_EXAM_RECORDS.length ? "Không tìm thấy phiếu khám phù hợp" : "Chưa có phiếu khám được lập"}</strong>
            {DOCTOR_EXAM_RECORDS.length > 0 && <span>Thử từ khóa hoặc bộ lọc khác.</span>}
            {(search || filter !== "all") && <button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button>}
          </div>
        )}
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
        <div className="doctor-record-person-main"><strong>{record.patient.fullName}</strong><span>{record.patient.gender} · {record.patient.age} tuổi · CCCD {record.patient.maskedCccd}</span></div>
        <div className="doctor-record-person-chips">
          <span><strong>{record.bloodType}</strong><small>Nhóm máu</small></span>
          <span className={record.allergies.length ? "is-warning" : ""}><strong>{record.allergies.length ? "Có dị ứng" : "Chưa ghi nhận"}</strong><small>Dị ứng</small></span>
          <span><strong>Mức {record.riskLevel}</strong><small>Nguy cơ</small></span>
        </div>
      </section>

      <div className="doctor-record-detail-grid">
        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon"><ClipboardList size={19} /></span><h3>Thông tin phiếu</h3></div>
          <dl className="doctor-record-facts">
            <div><dt>Ngày khám</dt><dd>{record.date}</dd></div>
            <div><dt>Gói khám</dt><dd>{record.packageName}</dd></div>
            <div><dt>Bác sĩ khám</dt><dd>{record.doctorName}</dd></div>
            <div><dt>Trạng thái</dt><dd><span className="doctor-record-complete"><CheckCircle2 size={15} />Đã hoàn tất</span></dd></div>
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
            <div><dt>Lịch tái khám</dt><dd>{record.followUp ? <>{record.followUp.date} · {record.followUp.time}{record.followUp.note && <small>{record.followUp.note}</small>}</> : <EmptyValue>Không hẹn tái khám</EmptyValue>}</dd></div>
          </dl>
        </section>

        <section className="doctor-record-detail-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-mint"><Pill size={19} /></span><h3>Đơn thuốc BHYT</h3></div>
          {record.prescriptions.length ? (
            <div className="doctor-record-prescriptions">
              {record.prescriptions.map((item) => <article key={item.name}><strong>{item.name}</strong><span>{item.dosage} · {item.timing} · {item.duration}</span></article>)}
            </div>
          ) : <div className="doctor-record-no-data">Phiếu khám này không có đơn thuốc.</div>}
        </section>

        <section className="doctor-record-detail-card doctor-record-referral-card">
          <div className="doctor-record-card-title"><span className="doctor-record-card-icon icon-amber"><ArrowRight size={19} /></span><h3>Hồ sơ chuyển tuyến</h3></div>
          {record.referral ? (
            <dl className="doctor-record-facts doctor-record-facts--stacked">
              <div><dt>Mã hồ sơ</dt><dd>{record.referral.code}</dd></div>
              <div><dt>Bệnh viện tiếp nhận</dt><dd>{record.referral.facility}</dd></div>
              <div><dt>Hiệu lực đến</dt><dd>{record.referral.validUntil}</dd></div>
              <div><dt>Lý do chuyển tuyến</dt><dd>{record.referral.reason}</dd></div>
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

export default function DoctorExamRecordsPage() {
  const [selectedRecord, setSelectedRecord] = useState<DoctorExamRecord | null>(null);

  return selectedRecord
    ? <RecordDetail record={selectedRecord} onBack={() => setSelectedRecord(null)} />
    : <RecordsList onOpen={setSelectedRecord} />;
}
