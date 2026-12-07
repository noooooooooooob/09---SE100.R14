import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  MapPin,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import type { Catalog } from "../catalog/catalog";
import { ageLabel, cycleLabel, genderLabel } from "../catalog/catalog";
import { useCatalogRequest } from "../catalog/useCatalogRequest";
import {
  confirmedRiskLabel,
  formatAppointmentDate,
  formatDate,
  insuranceStatusLabel,
} from "../dashboard/dashboard";
import { useCitizenDashboard } from "../dashboard/useCitizenDashboard";
import "../dashboard/CitizenDashboard.css";

function appointmentTime(startTime: string | null, endTime: string | null) {
  if (!startTime || !endTime) return "Chưa có khung giờ";
  return `${startTime.slice(0, 5)} – ${endTime.slice(0, 5)}`;
}

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const dashboard = useCitizenDashboard();
  // Reuse danh mục đã lọc theo hồ sơ ở backend để các gói gợi ý không bị hard-code.
  const catalog = useCatalogRequest<Catalog>("/api/v1/citizen/packages");

  if (dashboard.loading) {
    return <section className="citizen-dashboard-state" role="status">Đang tải tổng quan sức khỏe…</section>;
  }

  if (dashboard.error || !dashboard.data) {
    return (
      <section className="citizen-dashboard-state citizen-dashboard-state--error" role="alert">
        <h1>Chưa tải được tổng quan</h1>
        <p>{dashboard.error || "Vui lòng thử lại sau."}</p>
        <button className="citizen-dashboard-button" onClick={dashboard.retry} type="button">
          Thử lại
        </button>
      </section>
    );
  }

  const data = dashboard.data;
  const packages = catalog.data?.packages.slice(0, 3) ?? [];
  const riskLabel = confirmedRiskLabel(data.latestExam?.confirmedRiskLevel ?? null);
  const riskLevel = data.latestExam?.confirmedRiskLevel;
  const missingContact: string[] = [];
  if (!data.contact.phonePresent) missingContact.push("số điện thoại");
  if (!data.contact.addressPresent) missingContact.push("địa chỉ thường trú");

  return (
    <section className="citizen-dashboard" aria-labelledby="citizen-dashboard-title">
      <div className="citizen-dashboard-heading">
        <div>
          <h1 id="citizen-dashboard-title">
            Xin chào, {data.fullName || user?.fullName || "bạn"} <span aria-hidden="true">👋</span>
          </h1>
          <p>Đây là tổng quan hồ sơ sức khỏe và lịch khám của bạn.</p>
        </div>
        <span className={`citizen-dashboard-record-status ${data.maskedHealthRecordCode ? "is-linked" : "is-missing"}`}>
          <CheckCircle2 size={15} aria-hidden="true" />
          {data.maskedHealthRecordCode ? "SỔ SỨC KHỎE ĐÃ LIÊN KẾT" : "CHƯA CÓ SỔ SỨC KHỎE"}
        </span>
      </div>

      <div className="citizen-dashboard-summary-grid">
        <article className="citizen-dashboard-card citizen-dashboard-summary-card">
          <div className="citizen-dashboard-card-title"><HeartPulse size={18} aria-hidden="true" /><h2>Mã Sổ sức khỏe</h2></div>
          <p className="citizen-dashboard-caption">Định danh hồ sơ cá nhân</p>
          <strong className="citizen-dashboard-large-value">
            {data.maskedHealthRecordCode || "Chưa khởi tạo"}
          </strong>
          {data.maskedCccd && <p className="citizen-dashboard-secondary-value">CCCD {data.maskedCccd}</p>}
        </article>

        <article className="citizen-dashboard-card citizen-dashboard-summary-card">
          <div className="citizen-dashboard-card-title"><ShieldCheck size={18} aria-hidden="true" /><h2>Lượt khám sàng lọc</h2></div>
          <p className="citizen-dashboard-caption">Theo dữ liệu trong hồ sơ năm {data.screening.calendarYear}</p>
          <strong className={`citizen-dashboard-large-value ${data.screening.remainingThisYear > 0 ? "citizen-dashboard-large-value--green" : ""}`}>
            Còn {data.screening.remainingThisYear} / {data.screening.annualLimit} lượt
          </strong>
          <p className="citizen-dashboard-secondary-value">
            Đã ghi nhận {data.screening.completedThisYear} lượt · BHYT: {insuranceStatusLabel(data.screening.insuranceStatus)}
          </p>
        </article>

        <article className="citizen-dashboard-card citizen-dashboard-summary-card">
          <div className="citizen-dashboard-card-title"><Activity size={18} aria-hidden="true" /><h2>Chỉ số gần nhất</h2></div>
          <p className="citizen-dashboard-caption">
            {data.latestExam?.examinedAt
              ? `Cập nhật từ lần khám ${formatDate(data.latestExam.examinedAt)}`
              : "Chưa có lần khám được ghi nhận"}
          </p>
          <strong className="citizen-dashboard-large-value">
            BMI {data.latestExam?.bmi == null ? "—" : Number(data.latestExam.bmi).toFixed(1)}
          </strong>
          <p className={`citizen-dashboard-risk risk-${riskLevel ?? "unknown"}`}>
            {riskLabel}
          </p>
        </article>
      </div>

      <div className="citizen-dashboard-middle-grid">
        <article className="citizen-dashboard-card citizen-dashboard-appointment">
          <div className="citizen-dashboard-section-heading">
            <h2>Lịch hẹn sắp tới</h2>
            {data.upcomingAppointment && <span className="citizen-dashboard-pill">{data.upcomingAppointment.status}</span>}
          </div>

          {data.upcomingAppointment ? (
            <>
              <h3>{data.upcomingAppointment.packageName}</h3>
              <p className="citizen-dashboard-caption">
                Mã hẹn {data.upcomingAppointment.registrationCode}
              </p>
              <div className="citizen-dashboard-appointment-details">
                <strong>{formatAppointmentDate(data.upcomingAppointment.date)}</strong>
                <span>{appointmentTime(data.upcomingAppointment.startTime, data.upcomingAppointment.endTime)}</span>
                <span className="citizen-dashboard-location"><MapPin size={15} aria-hidden="true" />{data.upcomingAppointment.clinicName}</span>
              </div>
              <div className="citizen-dashboard-appointment-footer">
                <button
                  className="citizen-dashboard-button"
                  type="button"
                  onClick={() => setAppointmentOpen(true)}
                >
                  Xem lịch hẹn
                </button>
                <span className={`citizen-dashboard-qr ${data.upcomingAppointment.qrAvailable ? "is-ready" : "is-unavailable"}`}>
                  <QrCode size={16} aria-hidden="true" />
                  {data.upcomingAppointment.qrAvailable ? "QR sẵn sàng" : "Chưa có mã QR"}
                </span>
              </div>
            </>
          ) : (
            <div className="citizen-dashboard-empty-appointment">
              <CalendarDays size={24} aria-hidden="true" />
              <div>
                <strong>Bạn chưa có lịch hẹn sắp tới</strong>
                <p>Chọn gói khám phù hợp để bắt đầu đăng ký.</p>
              </div>
              <Link className="citizen-dashboard-button" to="/citizen/packages">Xem gói khám</Link>
            </div>
          )}
        </article>

        <article className="citizen-dashboard-card citizen-dashboard-tasks">
          <h2>Việc cần làm</h2>
          <div className="citizen-dashboard-task">
            <strong>{data.contact.complete ? "Thông tin liên hệ đã cập nhật" : "Hoàn thiện thông tin liên hệ"}</strong>
            <p className={data.contact.complete ? "task-complete" : "task-incomplete"}>
              {data.contact.complete
                ? "Đã có số điện thoại và địa chỉ thường trú"
                : `Còn thiếu ${missingContact.join(" và ") || "thông tin liên hệ"}`}
            </p>
          </div>
          <div className="citizen-dashboard-task">
            <strong>Theo dõi kết quả mới</strong>
            <p>
              {data.healthRecordUpdatedAt
                ? `Sổ sức khỏe cập nhật ${formatDate(data.healthRecordUpdatedAt)}`
                : "Sổ sức khỏe chưa có dữ liệu cập nhật"}
            </p>
          </div>
          <button
            className="citizen-dashboard-button"
            type="button"
            disabled
            title="Chức năng Sổ sức khỏe đang được phát triển"
          >
            Mở Sổ sức khỏe
          </button>
        </article>
      </div>

      <article className="citizen-dashboard-card citizen-dashboard-packages">
        <div className="citizen-dashboard-section-heading">
          <div>
            <h2>Khám sàng lọc phù hợp</h2>
            <p>Các gói được lọc theo độ tuổi, giới tính và nhóm đối tượng trong hồ sơ của bạn.</p>
          </div>
          <Link className="citizen-dashboard-text-link" to="/citizen/packages">Xem tất cả <ArrowRight size={16} /></Link>
        </div>

        {catalog.loading ? (
          <p className="citizen-dashboard-inline-state" role="status">Đang tải gói khám phù hợp…</p>
        ) : catalog.error ? (
          <div className="citizen-dashboard-inline-state citizen-dashboard-inline-state--error" role="status">
            <span>{catalog.error}</span>
            <button type="button" onClick={catalog.retry}>Thử lại</button>
          </div>
        ) : packages.length > 0 ? (
          <div className="citizen-dashboard-package-grid">
            {packages.map((item) => {
              const audience = item.ageRange?.trim()
                || item.targetGroups[0]
                || genderLabel(item.gender);
              return (
                <Link
                  className="citizen-dashboard-package-card"
                  key={item.code}
                  to={`/citizen/packages/${encodeURIComponent(item.code)}`}
                >
                  <strong>{item.name || item.code}</strong>
                  <span>{item.serviceCount} dịch vụ · {cycleLabel(item.cycleMonths)}</span>
                  <div><small>{ageLabel(audience)}</small><ArrowRight size={18} aria-hidden="true" /></div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="citizen-dashboard-inline-state">
            <ClipboardList size={18} aria-hidden="true" />
            <span>Hiện chưa có gói khám đang áp dụng phù hợp với hồ sơ của bạn.</span>
          </div>
        )}
        {catalog.data?.profile.missingFields.length ? (
          <p className="citizen-dashboard-profile-note">
            Hồ sơ còn thiếu {catalog.data.profile.missingFields.join(", ")}; danh mục chỉ hiển thị các gói xác định được là phù hợp.
          </p>
        ) : null}
      </article>

      {appointmentOpen && data.upcomingAppointment && (
        <div className="citizen-dashboard-modal-backdrop" onClick={() => setAppointmentOpen(false)}>
          <section
            className="citizen-dashboard-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="citizen-appointment-dialog-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="citizen-dashboard-modal-heading">
              <div>
                <p className="citizen-dashboard-caption">Lịch hẹn sàng lọc</p>
                <h2 id="citizen-appointment-dialog-title">{data.upcomingAppointment.packageName}</h2>
              </div>
              <button type="button" className="citizen-dashboard-button" onClick={() => setAppointmentOpen(false)}>
                Đóng
              </button>
            </div>
            <dl className="citizen-dashboard-appointment-info">
              <div><dt>Mã hẹn</dt><dd>{data.upcomingAppointment.registrationCode}</dd></div>
              <div><dt>Thời gian</dt><dd>{formatAppointmentDate(data.upcomingAppointment.date)}, {appointmentTime(data.upcomingAppointment.startTime, data.upcomingAppointment.endTime)}</dd></div>
              <div><dt>Trạm y tế</dt><dd>{data.upcomingAppointment.clinicName}</dd></div>
              <div><dt>Trạng thái</dt><dd>{data.upcomingAppointment.status}</dd></div>
            </dl>
            <p className="citizen-dashboard-modal-note">
              {data.upcomingAppointment.qrAvailable
                ? "Mã tiếp nhận QR đã được cấp và lưu trong phiếu hẹn. Màn hình này hiện chỉ hiển thị trạng thái mã."
                : "Phiếu hẹn chưa có mã QR. Vui lòng liên hệ trạm y tế để được hỗ trợ."}
            </p>
          </section>
        </div>
      )}
    </section>
  );
}
