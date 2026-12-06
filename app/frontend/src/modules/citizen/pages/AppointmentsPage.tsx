import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Appointment, AppointmentStatus } from "../../../types/appointment";
import "./AppointmentsPage.css";

// 5 khung giờ khám chuẩn theo đặc tả UC05 (mục 4.5)
const TIME_SLOTS = [
  { label: "07:30 – 09:00", start: "07:30", remainingQuota: 12 },
  { label: "09:00 – 10:30", start: "09:00", remainingQuota: 8 },
  { label: "10:30 – 11:30", start: "10:30", remainingQuota: 5 },
  { label: "13:30 – 15:00", start: "13:30", remainingQuota: 15 },
  { label: "15:00 – 16:30", start: "15:00", remainingQuota: 0 }, // Hết chỉ tiêu
];

const HEALTH_STATIONS = [
  {
    id: "TYT-BN",
    name: "Trạm Y tế phường Bến Nghé",
    address: "12 Nguyễn Huệ, phường Bến Nghé",
  },
  {
    id: "TYT-DK",
    name: "Trạm Y tế phường Đa Kao",
    address: "45 Nguyễn Đình Chiểu, phường Đa Kao",
  },
];

const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: "1",
    code: "DK-2026-0418",
    qrCodeValue: "QR-DK-2026-0418-V1",
    packageCode: "GOI-TQ-01",
    packageName: "Gói khám sức khỏe tổng quát",
    date: "15/12/2026",
    timeSlot: "09:00 – 10:30",
    startTimeShort: "09:00",
    stationId: "TYT-BN",
    locationName: "Trạm Y tế phường Bến Nghé",
    address: "12 Nguyễn Huệ, phường Bến Nghé",
    status: "CONFIRMED",
    hoursRemaining: 34,
  },
  {
    id: "2",
    code: "DK-2026-0391",
    qrCodeValue: "QR-DK-2026-0391-V1",
    packageCode: "GOI-TM-02",
    packageName: "Tầm soát tim mạch",
    date: "08/12/2026",
    timeSlot: "07:30 – 09:00",
    startTimeShort: "07:30",
    stationId: "TYT-BN",
    locationName: "Trạm Y tế phường Bến Nghé",
    address: "12 Nguyễn Huệ, phường Bến Nghé",
    status: "PENDING",
    hoursRemaining: 18, // Dưới 24h -> Hệ thống tự khóa nút Đổi/Hủy theo BR-04
  },
];

type TabType = "UPCOMING" | "COMPLETED" | "CANCELLED";

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>(MOCK_APPOINTMENTS);
  const [activeTab, setActiveTab] = useState<TabType>("UPCOMING");
  const [selectedId, setSelectedId] = useState<string>("1");

  // State cho Modal Dời lịch (UC06 - Luồng thay thế 4a)
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newStationId, setNewStationId] = useState<string>("TYT-BN");
  const [newDate, setNewDate] = useState<string>("2026-12-20");
  const [newSlot, setNewSlot] = useState<string>("09:00 – 10:30");

  const filteredAppointments = useMemo(() => {
    return appointments.filter((item) => {
      if (activeTab === "UPCOMING") {
        return item.status === "CONFIRMED" || item.status === "PENDING";
      }
      if (activeTab === "COMPLETED") return item.status === "COMPLETED";
      return item.status === "CANCELLED";
    });
  }, [appointments, activeTab]);

  const selectedAppointment = useMemo(() => {
    return (
      filteredAppointments.find((item) => item.id === selectedId) ||
      filteredAppointments[0] ||
      null
    );
  }, [filteredAppointments, selectedId]);

  const upcomingCount = appointments.filter(
    (a) => a.status === "CONFIRMED" || a.status === "PENDING"
  ).length;

  // UC06: Hủy lịch hẹn
  const handleCancelAppointment = (appt: Appointment) => {
    if (appt.hoursRemaining < 24) {
      alert("Không thể hủy lịch khi thời gian còn lại dưới 24 giờ trước giờ hẹn (BR-04).");
      return;
    }
    const confirmed = window.confirm(
      `Xác nhận hủy phiếu hẹn ${appt.code}?\nMã QR hẹn khám sẽ bị vô hiệu hóa và hoàn trả chỉ tiêu cho trạm y tế.`
    );
    if (!confirmed) return;

    setAppointments((prev) =>
      prev.map((item) =>
        item.id === appt.id ? { ...item, status: "CANCELLED" } : item
      )
    );
  };

  // Mở modal dời lịch
  const openRescheduleModal = (appt: Appointment) => {
    if (appt.hoursRemaining < 24) {
      alert("Không thể dời lịch khi thời gian còn lại dưới 24 giờ trước giờ hẹn (BR-04).");
      return;
    }
    setRescheduleTarget(appt);
    setNewStationId(appt.stationId);
    setNewSlot(appt.timeSlot);
  };

  // Xác nhận dời lịch & cấp lại mã QR mới
  const handleConfirmReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;

    const station = HEALTH_STATIONS.find((s) => s.id === newStationId) || HEALTH_STATIONS[0];
    const slotObj = TIME_SLOTS.find((s) => s.label === newSlot) || TIME_SLOTS[0];
    const [yyyy, mm, dd] = newDate.split("-");
    const formattedDate = `${dd}/${mm}/${yyyy}`;

    setAppointments((prev) =>
      prev.map((item) =>
        item.id === rescheduleTarget.id
          ? {
              ...item,
              stationId: station.id,
              locationName: station.name,
              address: station.address,
              date: formattedDate,
              timeSlot: slotObj.label,
              startTimeShort: slotObj.start,
              qrCodeValue: `${item.qrCodeValue.split("-V")[0]}-V${Date.now().toString().slice(-3)}`,
              hoursRemaining: 72,
            }
          : item
      )
    );
    setRescheduleTarget(null);
    alert("Dời lịch thành công! Hệ thống đã cập nhật phiếu đăng ký và cấp lại mã QR mới.");
  };

  const renderStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case "CONFIRMED":
        return <span className="appt-badge confirmed">ĐÃ XÁC NHẬN</span>;
      case "PENDING":
        return <span className="appt-badge pending">CHỜ XÁC NHẬN</span>;
      case "COMPLETED":
        return <span className="appt-badge completed">ĐÃ KHÁM</span>;
      case "CANCELLED":
        return <span className="appt-badge cancelled">ĐÃ HỦY</span>;
    }
  };

  const canModify = selectedAppointment ? selectedAppointment.hoursRemaining >= 24 : false;

  return (
    <div className="appt-page">
      {/* Header trang */}
      <div className="appt-header">
        <div>
          <h1>Lịch hẹn khám</h1>
          <p>Theo dõi và thay đổi lịch trước thời điểm khám tối thiểu 24 giờ.</p>
        </div>
        <div className="appt-header-actions"><span className="appt-count-badge">
          SẮP TỚI: {String(upcomingCount).padStart(2, "0")}
        </span><Link className="appt-book-link" to="/citizen/appointments/new">Đặt lịch khám</Link></div>
      </div>

      {/* Thanh chuyển Tab */}
      <div className="appt-tabs" role="tablist">
        <button
          type="button"
          className={`appt-tab ${activeTab === "UPCOMING" ? "active" : ""}`}
          onClick={() => setActiveTab("UPCOMING")}
        >
          Sắp tới
        </button>
        <button
          type="button"
          className={`appt-tab ${activeTab === "COMPLETED" ? "active" : ""}`}
          onClick={() => setActiveTab("COMPLETED")}
        >
          Đã hoàn thành
        </button>
        <button
          type="button"
          className={`appt-tab ${activeTab === "CANCELLED" ? "active" : ""}`}
          onClick={() => setActiveTab("CANCELLED")}
        >
          Đã hủy
        </button>
      </div>

      {/* Nội dung 2 cột */}
      <div className="appt-grid">
        {/* Cột trái: Danh sách lịch hẹn */}
        <section className="appt-card">
          <h2 className="appt-card-title">Danh sách phiếu đăng ký</h2>

          {filteredAppointments.length === 0 ? (
            <p className="appt-empty">Không có lịch hẹn nào trong mục này.</p>
          ) : (
            <div className="appt-list">
              {filteredAppointments.map((item) => {
                const isSelected = selectedAppointment?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`appt-item ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    {renderStatusBadge(item.status)}
                    <h3>{item.packageName}</h3>
                    <p className="appt-item-meta">
                      {item.code} · {item.date}, {item.startTimeShort}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {selectedAppointment && activeTab === "UPCOMING" && (
            <div className="appt-list-footer">
              <p className="appt-note">
                Không tạo lịch mới khi đang có lịch sàng lọc còn hiệu lực (BR-02).
              </p>
              <p className="appt-selected-code">
                Lịch được chọn: {selectedAppointment.code}
              </p>
              <div className="appt-actions">
                <button
                  type="button"
                  className="appt-btn-outline"
                  disabled={!canModify}
                  onClick={() => openRescheduleModal(selectedAppointment)}
                >
                  Đổi lịch
                </button>
                <button
                  type="button"
                  className="appt-btn-outline appt-btn-danger"
                  disabled={!canModify}
                  onClick={() => handleCancelAppointment(selectedAppointment)}
                >
                  Hủy lịch
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Cột phải: Chi tiết lịch hẹn & Mã QR tiếp nhận */}
        <section className="appt-card">
          <h2 className="appt-card-title">Chi tiết lịch hẹn</h2>

          {selectedAppointment ? (
            <div>
              <h3 className="appt-detail-name">{selectedAppointment.packageName}</h3>
              {renderStatusBadge(selectedAppointment.status)}

              <div className="appt-detail-info">
                <div>
                  <strong>
                    {selectedAppointment.date} · {selectedAppointment.timeSlot}
                  </strong>
                </div>
                <div>{selectedAppointment.locationName}</div>
                <div>{selectedAppointment.address}</div>
                <div>Mã hẹn: {selectedAppointment.code}</div>
                <div>
                  Mã QR tiếp nhận:{" "}
                  <strong className="appt-qr-code">{selectedAppointment.qrCodeValue}</strong>
                </div>
              </div>

              {activeTab === "UPCOMING" && (
                <>
                  <div className={`appt-rule-box ${!canModify ? "locked" : ""}`}>
                    <strong>
                      {canModify ? "Có thể thay đổi lịch" : "Đã khóa thao tác đổi / hủy lịch"}
                    </strong>
                    <span>
                      {canModify
                        ? `Còn ${selectedAppointment.hoursRemaining} giờ đến giờ khám (tối thiểu 24 giờ).`
                        : `Chỉ còn ${selectedAppointment.hoursRemaining} giờ đến giờ khám (quy định >= 24 giờ).`}
                    </span>
                  </div>

                  <div className="appt-detail-actions">
                    <button
                      type="button"
                      className="appt-btn-primary"
                      disabled={!canModify}
                      onClick={() => openRescheduleModal(selectedAppointment)}
                    >
                      Đổi lịch
                    </button>
                    <button
                      type="button"
                      className="appt-btn-outline appt-btn-danger"
                      disabled={!canModify}
                      onClick={() => handleCancelAppointment(selectedAppointment)}
                    >
                      Hủy lịch
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="appt-empty">Chọn một lịch hẹn để xem chi tiết.</p>
          )}
        </section>
      </div>

      {/* Modal Dời lịch khám (UC06) */}
      {rescheduleTarget && (
        <div className="appt-modal-backdrop" onClick={() => setRescheduleTarget(null)}>
          <div className="appt-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Dời lịch khám ({rescheduleTarget.code})</h3>
            <p className="appt-note">
              Chọn trạm y tế, ngày khám và khung giờ còn chỉ tiêu. Mã QR cũ sẽ được cấp lại.
            </p>

            <form onSubmit={handleConfirmReschedule} className="appt-modal-form">
              <label>
                <span>Trạm y tế thực hiện</span>
                <select
                  value={newStationId}
                  onChange={(e) => setNewStationId(e.target.value)}
                >
                  {HEALTH_STATIONS.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Ngày khám mới</span>
                <input
                  type="date"
                  value={newDate}
                  min="2026-12-06"
                  onChange={(e) => setNewDate(e.target.value)}
                  required
                />
              </label>

              <label>
                <span>Khung giờ khám (UC05)</span>
                <select value={newSlot} onChange={(e) => setNewSlot(e.target.value)}>
                  {TIME_SLOTS.map((slot) => (
                    <option
                      key={slot.label}
                      value={slot.label}
                      disabled={slot.remainingQuota === 0}
                    >
                      {slot.label}{" "}
                      {slot.remainingQuota === 0
                        ? "(Đã đầy chỉ tiêu)"
                        : `(Còn ${slot.remainingQuota} chỗ)`}
                    </option>
                  ))}
                </select>
              </label>

              <div className="appt-detail-actions">
                <button type="submit" className="appt-btn-primary">
                  Xác nhận dời lịch
                </button>
                <button
                  type="button"
                  className="appt-btn-outline"
                  onClick={() => setRescheduleTarget(null)}
                >
                  Đóng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
