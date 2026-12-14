import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  HeartPulse,
  Printer,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  formatReferralDate,
  getReferralDaysRemaining,
} from "../data/doctorReferralsData";
import type { DoctorReferralRecord, ReferralSendStatus } from "../data/doctorReferralsData";
import "./DoctorReferralsPage.css";

type ValidityFilter = "all" | "active" | "expiring" | "expired";
type ValidityState = "active" | "expiring" | "expired";
const DOCTOR_REFERRALS: DoctorReferralRecord[] = [];

const FILTERS: Array<{ id: ValidityFilter; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "active", label: "Còn hiệu lực" },
  { id: "expiring", label: "Sắp hết hạn" },
  { id: "expired", label: "Hết hạn" },
];

const SEND_STATUS_LABELS: Record<ReferralSendStatus, string> = {
  PENDING: "Chờ gửi",
  SENT: "Đã gửi",
  ACCEPTED: "Đã tiếp nhận",
  REJECTED: "Bị từ chối",
};

function getValidityState(record: DoctorReferralRecord): ValidityState {
  const days = getReferralDaysRemaining(record.validUntil);
  if (days < 0) return "expired";
  if (days <= 2) return "expiring";
  return "active";
}

function getExpiryText(days: number) {
  if (days < 0) return `Quá hạn ${Math.abs(days)} ngày`;
  if (days === 0) return "Hết hạn hôm nay";
  return `Còn ${days} ngày`;
}

function SendStatusBadge({ status }: { status: ReferralSendStatus }) {
  return <span className={`doctor-referral-status send-${status.toLowerCase()}`}>{SEND_STATUS_LABELS[status]}</span>;
}

function ValidityBadge({ state, days }: { state: ValidityState; days: number }) {
  const labels: Record<ValidityState, string> = {
    active: "Còn hiệu lực",
    expiring: days === 0 ? "Hết hạn hôm nay" : `Sắp hết hạn · ${getExpiryText(days)}`,
    expired: "Hết hiệu lực",
  };
  return <span className={`doctor-referral-validity validity-${state}`}>{labels[state]}</span>;
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof FileText;
  tone: "teal" | "green" | "amber" | "red";
}) {
  return (
    <article className={`doctor-referral-summary-card tone-${tone}`}>
      <span className="doctor-referral-summary-icon"><Icon size={20} aria-hidden="true" /></span>
      <div><span>{label}</span><strong>{value}</strong></div>
    </article>
  );
}

function ReferralsList({ onOpen }: { onOpen: (record: DoctorReferralRecord) => void }) {
  const [filter, setFilter] = useState<ValidityFilter>("all");
  const [search, setSearch] = useState("");

  const summary = useMemo(() => {
    return DOCTOR_REFERRALS.reduce((counts, record) => {
      counts[getValidityState(record)] += 1;
      return counts;
    }, { active: 0, expiring: 0, expired: 0 });
  }, []);

  const records = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi-VN");
    return DOCTOR_REFERRALS.filter((record) => {
      const state = getValidityState(record);
      const matchesFilter = filter === "all" || state === filter;
      const matchesSearch = !query
        || record.code.toLocaleLowerCase("vi-VN").includes(query)
        || record.patient.name.toLocaleLowerCase("vi-VN").includes(query)
        || record.patient.maskedCccd.toLocaleLowerCase("vi-VN").includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [filter, search]);

  return (
    <section className="doctor-referrals-page">
      <header className="doctor-referrals-intro">
        <div>
          <span className="doctor-section-eyebrow">CHUYỂN TUYẾN</span>
          <h2 className="doctor-page-title">Hồ sơ chuyển tuyến</h2>
          <p className="doctor-page-subtitle">Theo dõi tình trạng gửi và thời hạn của hồ sơ đã lập.</p>
        </div>
      </header>

      <div className="doctor-referral-summary-grid">
        <SummaryCard label="Tổng hồ sơ" value={DOCTOR_REFERRALS.length} icon={FileText} tone="teal" />
        <SummaryCard label="Còn hiệu lực" value={summary.active} icon={CheckCircle2} tone="green" />
        <SummaryCard label="Sắp hết hạn · 2 ngày" value={summary.expiring} icon={Clock3} tone="amber" />
        <SummaryCard label="Hết hạn" value={summary.expired} icon={CircleAlert} tone="red" />
      </div>

      <section className="doctor-referrals-card" aria-label="Danh sách hồ sơ chuyển tuyến">
        <div className="doctor-referrals-toolbar">
          <label className="doctor-referrals-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              aria-label="Tìm theo mã hồ sơ, tên người dân hoặc CCCD"
              placeholder="Tìm mã hồ sơ, tên người dân hoặc CCCD"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="doctor-referrals-filters" aria-label="Lọc theo thời hạn">
            {FILTERS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`doctor-referrals-filter${filter === item.id ? " is-active" : ""}`}
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
                {item.id !== "all" && <span>{summary[item.id]}</span>}
              </button>
            ))}
            {(search || filter !== "all") && <button className="doctor-referrals-clear" type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button>}
          </div>
        </div>

        {records.length ? (
          <div className="doctor-referrals-table-wrap">
            <table className="doctor-referrals-table">
              <thead><tr>
                <th scope="col">Mã hồ sơ</th>
                <th scope="col">Ngày lập</th>
                <th scope="col">Người dân</th>
                <th scope="col">Bệnh viện nhận</th>
                <th scope="col">Hạn hiệu lực</th>
                <th scope="col">Trạng thái gửi</th>
                <th scope="col"><span className="visually-hidden">Thao tác</span></th>
              </tr></thead>
              <tbody>
                {records.map((record) => {
                  const days = getReferralDaysRemaining(record.validUntil);
                  const validity = getValidityState(record);
                  return (
                    <tr key={record.code}>
                      <td><strong className="doctor-referral-code">{record.code}</strong></td>
                      <td>{formatReferralDate(record.createdAt)}</td>
                      <td><div className="doctor-referral-patient"><strong>{record.patient.name}</strong><span>{record.patient.gender} · {record.patient.age} tuổi · CCCD {record.patient.maskedCccd}</span></div></td>
                      <td>{record.facility}</td>
                      <td><div className="doctor-referral-expiry"><strong>{formatReferralDate(record.validUntil)}</strong><ValidityBadge state={validity} days={days} /></div></td>
                      <td><SendStatusBadge status={record.sendStatus} /></td>
                      <td><button className="doctor-referral-view-button" type="button" onClick={() => onOpen(record)}>Xem hồ sơ <ArrowRight size={16} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="doctor-referrals-empty">
            <Search size={28} aria-hidden="true" />
            <strong>{DOCTOR_REFERRALS.length ? "Không tìm thấy hồ sơ chuyển tuyến" : "Chưa có hồ sơ chuyển tuyến"}</strong>
            {DOCTOR_REFERRALS.length > 0 && <span>Thử từ khóa hoặc bộ lọc khác.</span>}
            {(search || filter !== "all") && <button type="button" onClick={() => { setSearch(""); setFilter("all"); }}>Xóa bộ lọc</button>}
          </div>
        )}
      </section>
    </section>
  );
}

function ReferralTimeline({ record }: { record: DoctorReferralRecord }) {
  const sent = record.sendStatus !== "PENDING";
  const responded = record.sendStatus === "ACCEPTED" || record.sendStatus === "REJECTED";
  const stages = [
    { label: "Đã lập", date: formatReferralDate(record.createdAt), complete: true, current: false },
    {
      label: record.sendStatus === "PENDING" ? "Chờ gửi" : "Đã gửi",
      date: record.sentAt ? formatReferralDate(record.sentAt) : "Đang chờ xử lý",
      complete: sent,
      current: !sent,
    },
    {
      label: record.sendStatus === "ACCEPTED" ? "Đã tiếp nhận" : record.sendStatus === "REJECTED" ? "Bị từ chối" : "Phản hồi bệnh viện",
      date: record.responseAt ? formatReferralDate(record.responseAt) : "Chưa có phản hồi",
      complete: responded,
      current: sent && !responded,
      rejected: record.sendStatus === "REJECTED",
    },
  ];

  return (
    <ol className="doctor-referral-timeline" aria-label="Tiến trình gửi hồ sơ">
      {stages.map((stage, index) => (
        <li className={`${stage.complete ? "is-complete" : ""}${stage.current ? " is-current" : ""}${stage.rejected ? " is-rejected" : ""}`} key={stage.label}>
          <span className="doctor-referral-step-icon">{stage.complete && !stage.rejected ? <Check size={15} /> : index + 1}</span>
          <div><strong>{stage.label}</strong><span>{stage.date}</span></div>
        </li>
      ))}
    </ol>
  );
}

function DetailCard({ icon: Icon, title, tone = "teal", children }: {
  icon: typeof FileText;
  title: string;
  tone?: "teal" | "blue" | "amber" | "violet";
  children: ReactNode;
}) {
  return (
    <section className="doctor-referral-detail-card">
      <div className="doctor-referral-detail-card-heading"><span className={`doctor-referral-detail-icon icon-${tone}`}><Icon size={19} aria-hidden="true" /></span><h3>{title}</h3></div>
      {children}
    </section>
  );
}

function DetailFacts({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return <dl className="doctor-referral-facts">{items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}

function ReferralDetail({ record, onBack }: { record: DoctorReferralRecord; onBack: () => void }) {
  const days = getReferralDaysRemaining(record.validUntil);
  const validity = getValidityState(record);

  return (
    <section className="doctor-referrals-page doctor-referral-detail-page">
      <div className="doctor-referral-detail-actions-top">
        <button className="doctor-referral-back-link" type="button" onClick={onBack}><ArrowLeft size={17} />Danh sách hồ sơ</button>
        <button className="doctor-referral-secondary-button" type="button" onClick={() => window.print()}><Printer size={17} />In / lưu PDF</button>
      </div>

      <header className="doctor-referral-detail-title">
        <div><span className="doctor-section-eyebrow">CHI TIẾT HỒ SƠ CHUYỂN TUYẾN</span><h2 className="doctor-page-title">{record.code}</h2><p className="doctor-page-subtitle">Lập ngày {formatReferralDate(record.createdAt)}</p></div>
        <div className="doctor-referral-detail-badges"><SendStatusBadge status={record.sendStatus} /><ValidityBadge state={validity} days={days} /></div>
      </header>

      <section className="doctor-referral-person-card">
        <span className="doctor-referral-person-avatar"><HeartPulse size={24} aria-hidden="true" /></span>
        <div className="doctor-referral-person-copy"><strong>{record.patient.name}</strong><span>{record.patient.gender} · {record.patient.age} tuổi · CCCD {record.patient.maskedCccd}</span></div>
        <div className="doctor-referral-person-chips"><span><strong>{record.patient.bloodType}</strong><small>Nhóm máu</small></span><span><strong>Mức {record.riskLevel}</strong><small>Nguy cơ</small></span></div>
      </section>

      <ReferralTimeline record={record} />

      {validity !== "active" && (
        <div className={`doctor-referral-expiry-alert alert-${validity}`} role="status">
          {validity === "expired" ? <CircleAlert size={19} /> : <Clock3 size={19} />}
          <div><strong>{validity === "expired" ? "Hồ sơ đã hết hiệu lực" : "Hồ sơ sắp hết hiệu lực"}</strong><span>{validity === "expired" ? `Hết hiệu lực từ ${formatReferralDate(record.validUntil)}.` : `Còn ${days} ngày hiệu lực, đến ${formatReferralDate(record.validUntil)}.`}</span></div>
        </div>
      )}

      {record.sendStatus === "REJECTED" && record.rejectionReason && (
        <div className="doctor-referral-expiry-alert alert-expired" role="status"><CircleAlert size={19} /><div><strong>Bệnh viện chưa tiếp nhận hồ sơ</strong><span>{record.rejectionReason}</span></div></div>
      )}

      <div className="doctor-referral-detail-grid">
        <div className="doctor-referral-detail-column">
          <DetailCard icon={FileText} title="Thông tin hồ sơ">
            <DetailFacts items={[
              { label: "Mã hồ sơ", value: record.code },
              { label: "Ngày lập", value: formatReferralDate(record.createdAt) },
              { label: "Hạn hiệu lực", value: <>{formatReferralDate(record.validUntil)} <span className="doctor-referral-days-note">({getExpiryText(days)})</span></> },
              { label: "Trạng thái gửi", value: <SendStatusBadge status={record.sendStatus} /> },
              ...(record.externalReference ? [{ label: "Mã tiếp nhận", value: record.externalReference }] : []),
            ]} />
          </DetailCard>

          <DetailCard icon={ShieldAlert} title="Lý do chuyển tuyến" tone="amber">
            <p className="doctor-referral-reason">{record.reason}</p>
          </DetailCard>

          <DetailCard icon={FileText} title="Thuốc đã dùng tại trạm">
            {record.medications.length ? <ul className="doctor-referral-medications">{record.medications.map((item) => <li key={item.name}><strong>{item.name}</strong><span>{item.instructions}</span></li>)}</ul> : <p className="doctor-referral-no-data">Không ghi nhận thuốc đã dùng tại trạm.</p>}
            <div className="doctor-referral-allergies"><strong>Dị ứng</strong><span>{record.allergies.length ? record.allergies.join("; ") : "Không ghi nhận"}</span></div>
          </DetailCard>
        </div>

        <div className="doctor-referral-detail-column">
          <DetailCard icon={Building2} title="Nơi tiếp nhận" tone="blue">
            <DetailFacts items={[
              { label: "Bệnh viện", value: record.facility },
              { label: "Tuyến", value: record.facilityLevel },
              { label: "Chuyên khoa", value: record.specialty },
              { label: "Người lập", value: record.creator },
            ]} />
          </DetailCard>

          <DetailCard icon={HeartPulse} title="Tóm tắt lâm sàng" tone="violet">
            <div className="doctor-referral-summary-block"><strong>Bệnh sử</strong><p>{record.medicalHistory}</p></div>
            <div className="doctor-referral-summary-block"><strong>Diễn biến lâm sàng</strong><p>{record.clinicalProgress}</p></div>
            {record.measurements.length > 0 && <div className="doctor-referral-detail-measurements"><strong>Sinh hiệu và cận lâm sàng</strong><ul>{record.measurements.map((item) => <li key={item.label}><span>{item.label}</span><b>{item.value}</b></li>)}</ul></div>}
          </DetailCard>
        </div>
      </div>

      <div className="doctor-referral-detail-actions-bottom"><button className="doctor-referral-back-button" type="button" onClick={onBack}><ArrowLeft size={17} />Quay lại danh sách</button></div>
    </section>
  );
}

export default function DoctorReferralsPage() {
  const [selectedRecord, setSelectedRecord] = useState<DoctorReferralRecord | null>(null);
  return selectedRecord
    ? <ReferralDetail record={selectedRecord} onBack={() => setSelectedRecord(null)} />
    : <ReferralsList onOpen={setSelectedRecord} />;
}
