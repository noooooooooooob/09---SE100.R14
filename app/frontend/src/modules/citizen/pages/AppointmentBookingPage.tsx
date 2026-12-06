import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowLeft, ArrowRight, CalendarDays, Check, CircleAlert, Clock3, HeartPulse, MapPin, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Link, useSearchParams } from "react-router-dom";
import axiosClient from "../../../services/api/axiosClient";
import type { Catalog, PackageSummary } from "../catalog/catalog";
import { cycleLabel } from "../catalog/catalog";
import { CatalogFeedback } from "../catalog/CatalogFeedback";
import { useCatalogRequest } from "../catalog/useCatalogRequest";
import type { Appointment } from "../../../types/appointment";
import "./AppointmentBookingPage.css";

type Step = 1 | 2 | 3;
type Station = { stationId: string; name: string; address: string | null };
type Slot = {
  shiftId: string;
  date: string;
  startTime: string;
  endTime: string;
  doctorName: string | null;
  remainingSeats: number;
  available: boolean;
};
type Eligibility = {
  bhytVerified: boolean;
  bhytStatus: string | null;
  bhytExpiryDate: string | null;
  entitlementYear: number;
  freeRightAvailable: boolean;
  hasActiveAppointment: boolean;
  canBook: boolean;
  blockers: string[];
};

const todayValue = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const displayDate = (date: string) => {
  if (!date) return "Chưa chọn ngày";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "full", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
};

const errorMessage = (error: unknown, fallback: string) =>
  axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : fallback;

export default function AppointmentBookingPage() {
  const [searchParams] = useSearchParams();
  const packageCodeFromUrl = searchParams.get("packageCode") ?? "";
  const { data: catalog, loading: catalogLoading, error: catalogError, retry: retryCatalog } =
    useCatalogRequest<Catalog>("/api/v1/citizen/packages");
  const [step, setStep] = useState<Step>(packageCodeFromUrl ? 2 : 1);
  const [packageCode, setPackageCode] = useState(packageCodeFromUrl);
  const [stations, setStations] = useState<Station[]>([]);
  const [stationId, setStationId] = useState("");
  const [date, setDate] = useState(todayValue);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState("");
  const [eligibility, setEligibility] = useState<Eligibility | null>(null);
  const [loadingStations, setLoadingStations] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [eligibilityAttempt, setEligibilityAttempt] = useState(0);
  const [stationAttempt, setStationAttempt] = useState(0);
  const [slotAttempt, setSlotAttempt] = useState(0);
  const [stationError, setStationError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedDetails, setConfirmedDetails] = useState(false);
  const [appointment, setAppointment] = useState<Appointment | null>(null);

  const selectedPackage: PackageSummary | undefined = useMemo(
    () => catalog?.packages.find((item) => item.code === packageCode),
    [catalog, packageCode]
  );
  const selectedStation = stations.find((item) => item.stationId === stationId);
  const selectedSlot = slots.find((item) => item.shiftId === selectedShiftId);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingStations(true);
    axiosClient.get<Station[]>("/api/v1/citizen/appointments/booking/stations", {
      signal: controller.signal,
      timeout: 15000,
    }).then((response) => {
      if (controller.signal.aborted) return;
      setStations(response.data);
      setStationId((current) => current || response.data[0]?.stationId || "");
      setStationError("");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setStationError(errorMessage(error, "Không thể tải danh sách trạm y tế."));
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingStations(false);
    });
    return () => controller.abort();
  }, [stationAttempt]);

  useEffect(() => {
    if (!catalog || !packageCodeFromUrl) return;
    if (catalog.packages.some((item) => item.code === packageCodeFromUrl)) {
      setPackageCode(packageCodeFromUrl);
      setStep(2);
    } else {
      setPackageCode("");
      setStep(1);
    }
  }, [catalog, packageCodeFromUrl]);

  useEffect(() => {
    if (!stationId || !date) {
      setSlots([]);
      return;
    }
    const controller = new AbortController();
    setSlots([]);
    setLoadingSlots(true);
    setSelectedShiftId("");
    axiosClient.get<Slot[]>("/api/v1/citizen/appointments/booking/slots", {
      params: { stationId, date },
      signal: controller.signal,
      timeout: 15000,
    }).then((response) => {
      if (!controller.signal.aborted) setSlots(response.data);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setBookingError(errorMessage(error, "Không thể tải khung giờ khám."));
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingSlots(false);
    });
    return () => controller.abort();
  }, [stationId, date, slotAttempt]);

  useEffect(() => {
    if (!date) {
      setEligibility(null);
      return;
    }
    const controller = new AbortController();
    setLoadingEligibility(true);
    axiosClient.get<Eligibility>("/api/v1/citizen/appointments/booking/eligibility", {
      params: { date },
      signal: controller.signal,
      timeout: 15000,
    }).then((response) => {
      if (!controller.signal.aborted) setEligibility(response.data);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setEligibility(null);
        setBookingError(errorMessage(error, "Không thể kiểm tra điều kiện đăng ký."));
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingEligibility(false);
    });
    return () => controller.abort();
  }, [date, eligibilityAttempt]);

  const handleBooking = async () => {
    if (!selectedPackage || !selectedSlot || !eligibility?.canBook) return;
    setIsSubmitting(true);
    setBookingError("");
    try {
      const response = await axiosClient.post<Appointment>("/api/v1/citizen/appointments", {
        packageCode: selectedPackage.code,
        shiftId: selectedSlot.shiftId,
      });
      setAppointment(response.data);
    } catch (error: unknown) {
      setBookingError(errorMessage(error, "Chưa đặt được lịch. Vui lòng kiểm tra lại thông tin và thử lại."));
      setStep(2);
      setEligibility(null);
      setEligibilityAttempt((current) => current + 1);
      setSlotAttempt((current) => current + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (appointment) {
    return <section className="booking-page" aria-labelledby="booking-success-title">
      <div className="booking-success-card">
        <span className="booking-success-icon"><Check size={30} aria-hidden="true" /></span>
        <p className="booking-eyebrow">ĐĂNG KÝ THÀNH CÔNG</p>
        <h1 id="booking-success-title">Lịch khám đã được xác nhận</h1>
        <p className="booking-success-copy">Lưu mã QR này để xuất trình tại trạm y tế khi đến khám.</p>
        <div className="booking-qr-wrap"><QRCodeSVG value={appointment.qrCodeValue} size={210} level="M" includeMargin /></div>
        <div className="booking-success-details">
          <strong>{appointment.packageName}</strong>
          <span>Mã phiếu: {appointment.code}</span>
          <span>{appointment.date} · {appointment.timeSlot}</span>
          <span>{appointment.locationName}</span>
          <small>Mã QR chứa mã tiếp nhận của phiếu, không chứa thông tin sức khỏe.</small>
        </div>
        <div className="booking-success-actions">
          <Link className="booking-button booking-button-primary" to="/citizen/appointments">Xem lịch hẹn</Link>
          <Link className="booking-button booking-button-secondary" to="/citizen/packages">Về gói khám</Link>
        </div>
      </div>
    </section>;
  }

  return <section className="booking-page" aria-labelledby="booking-title">
    <div className="booking-heading">
      <p className="booking-eyebrow">ĐẶT LỊCH KHÁM SÀNG LỌC</p>
      <h1 id="booking-title">Đăng ký lịch khám</h1>
      <p>Chọn gói khám, trạm y tế và khung giờ còn chỉ tiêu.</p>
    </div>

    <ol className="booking-progress" aria-label="Tiến trình đăng ký">
      {["Gói khám", "Thời gian", "Xác nhận"].map((label, index) => {
        const itemStep = (index + 1) as Step;
        return <li key={label} className={step === itemStep ? "active" : step > itemStep ? "complete" : ""}>
          <span>{step > itemStep ? <Check size={14} /> : `0${itemStep}`}</span>{label}
        </li>;
      })}
    </ol>

    {catalogLoading ? <CatalogFeedback title="Đang tải gói khám…" /> : catalogError || !catalog ?
      <CatalogFeedback title="Chưa tải được gói khám" error><p>{catalogError}</p><button className="booking-button booking-button-secondary" onClick={retryCatalog}>Thử lại</button></CatalogFeedback> : <>
      {step === 1 && <section className="booking-card booking-package-step">
        <div className="booking-card-heading"><div><h2>Chọn gói khám</h2><p>Gói khám được lọc theo thông tin hồ sơ của bạn.</p></div><HeartPulse size={22} aria-hidden="true" /></div>
        {catalog.packages.length === 0 ? <CatalogFeedback title="Chưa có gói khám phù hợp"><p>Liên hệ trạm y tế để kiểm tra hoặc cập nhật hồ sơ người dân.</p></CatalogFeedback> : <>
          <label className="booking-field"><span>Gói khám sàng lọc</span><select value={packageCode} onChange={(event) => setPackageCode(event.target.value)}>
            <option value="">Chọn gói khám</option>
            {catalog.packages.map((item) => <option key={item.code} value={item.code}>{item.name || item.code}</option>)}
          </select></label>
          {selectedPackage && <div className="booking-package-summary"><strong>{selectedPackage.name || selectedPackage.code}</strong><span>{selectedPackage.serviceCount} dịch vụ · {cycleLabel(selectedPackage.cycleMonths)}</span><small>{selectedPackage.servicePreview.length ? selectedPackage.servicePreview.join(" · ") : "Danh mục dịch vụ đang được cập nhật."}</small></div>}
          <div className="booking-card-actions"><Link className="booking-button booking-button-secondary" to="/citizen/packages"><ArrowLeft size={16} />Danh mục gói</Link>
            <button className="booking-button booking-button-primary" disabled={!selectedPackage} onClick={() => setStep(2)}>Tiếp tục chọn thời gian<ArrowRight size={16} /></button></div>
        </>}
      </section>}

      {step === 2 && selectedPackage && <>
        <div className="booking-layout">
          <section className="booking-card booking-selection-card">
            <div className="booking-card-heading"><div><h2>Chọn lịch khám</h2><p>Gói: {selectedPackage.name || selectedPackage.code}</p></div><span className="booking-package-chip">{selectedPackage.code}</span></div>
            <label className="booking-field"><span>Trạm y tế</span><select value={stationId} onChange={(event) => { setStationId(event.target.value); setSelectedShiftId(""); setBookingError(""); }} disabled={loadingStations || stations.length === 0}>
              {loadingStations && <option value="">Đang tải trạm y tế…</option>}
              {!loadingStations && stations.length === 0 && <option value="">Chưa có trạm trong hệ thống</option>}
              {stations.map((station) => <option key={station.stationId} value={station.stationId}>{station.name}{station.address ? ` · ${station.address}` : ""}</option>)}
            </select>{stationError && <small className="booking-error-text">{stationError} <button type="button" className="booking-inline-retry" onClick={() => setStationAttempt((current) => current + 1)}>Tải lại</button></small>}</label>
            <div className="booking-fields-grid">
              <label className="booking-field"><span>Ngày khám</span><input type="date" min={todayValue()} value={date} onChange={(event) => { setDate(event.target.value); setSelectedShiftId(""); setBookingError(""); }} /></label>
              <label className="booking-field"><span>Bác sĩ phụ trách ca</span><div className="booking-readonly-value">{selectedSlot?.doctorName || "Chọn khung giờ để xem bác sĩ"}</div></label>
            </div>
            <div className="booking-slots-heading"><div><h3>Khung giờ</h3><p>{displayDate(date)}</p></div><Clock3 size={18} aria-hidden="true" /></div>
            {loadingSlots ? <p className="booking-inline-state">Đang tải khung giờ…</p> : slots.length === 0 ? <div className="booking-empty-slots"><CalendarDays size={22} /><span>Ngày này chưa có ca khám được xếp lịch.</span></div> : <div className="booking-slot-grid">
              {slots.map((slot) => <button key={slot.shiftId} type="button" className={`booking-slot${selectedShiftId === slot.shiftId ? " selected" : ""}${!slot.available ? " unavailable" : ""}`} disabled={!slot.available} onClick={() => { setSelectedShiftId(slot.shiftId); setBookingError(""); }}>
                <strong>{slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}</strong>
                <span>{slot.available ? `Còn ${slot.remainingSeats} chỗ` : slot.doctorName ? "Đã hết lượt" : "Chưa phân công bác sĩ"}</span>
              </button>)}
            </div>}
            <div className="booking-card-actions booking-selection-actions"><button className="booking-button booking-button-secondary" onClick={() => setStep(1)}><ArrowLeft size={16} />Đổi gói khám</button>
              <button className="booking-button booking-button-primary" disabled={!selectedSlot || !eligibility?.canBook || loadingEligibility} onClick={() => { setBookingError(""); setConfirmedDetails(false); setStep(3); }}>Tiếp tục xác nhận<ArrowRight size={16} /></button></div>
          </section>

          <aside className="booking-card booking-eligibility-card" aria-labelledby="booking-eligibility-title">
            <div className="booking-card-heading"><div><h2 id="booking-eligibility-title">Điều kiện đăng ký</h2><p>Được hệ thống kiểm tra trước khi tạo lịch.</p></div><ShieldCheck size={21} aria-hidden="true" /></div>
            {loadingEligibility ? <p className="booking-inline-state">Đang kiểm tra quyền lợi…</p> : eligibility ? <>
              <div className={`booking-status-pill ${eligibility.bhytVerified ? "ok" : "blocked"}`}>{eligibility.bhytVerified ? "BHYT ĐÃ XÁC MINH" : "BHYT CHƯA XÁC MINH"}</div>
              <div className="booking-rule-row"><strong>BHYT</strong><span>{eligibility.bhytVerified ? `Còn hiệu lực đến ${eligibility.bhytExpiryDate}` : eligibility.bhytStatus || "Chưa có thông tin thẻ hợp lệ"}</span></div>
              <div className="booking-rule-row"><strong>Quyền khám miễn phí</strong><span className={eligibility.freeRightAvailable ? "booking-good-text" : "booking-bad-text"}>{eligibility.freeRightAvailable ? `Còn lượt trong năm ${eligibility.entitlementYear}` : `Đã sử dụng hoặc đang giữ lượt năm ${eligibility.entitlementYear}`}</span></div>
              <div className="booking-rule-row"><strong>Lịch hẹn hiện tại</strong><span className={eligibility.hasActiveAppointment ? "booking-bad-text" : "booking-good-text"}>{eligibility.hasActiveAppointment ? "Bạn đang có lịch còn hiệu lực" : "Không có lịch sàng lọc còn hiệu lực"}</span></div>
              {eligibility.blockers.length > 0 && <div className="booking-warning" role="status"><CircleAlert size={18} /><div><strong>Chưa thể đăng ký</strong><ul>{eligibility.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)}</ul></div></div>}
              <p className="booking-capacity-note">{selectedSlot ? `Khung giờ đang chọn · còn ${selectedSlot.remainingSeats} chỗ` : "Chọn khung giờ để xem bác sĩ và số chỗ còn lại."}</p>
            </> : <div className="booking-warning-text">Chưa kiểm tra được điều kiện. <button className="booking-inline-retry" onClick={() => setEligibilityAttempt((current) => current + 1)}>Thử kiểm tra lại</button></div>}
            {bookingError && <div className="booking-error-banner" role="alert"><span>{bookingError}</span><button type="button" className="booking-inline-retry" onClick={() => { setBookingError(""); setEligibilityAttempt((current) => current + 1); setSlotAttempt((current) => current + 1); }}>Tải lại dữ liệu</button></div>}
          </aside>
        </div>
      </>}

      {step === 2 && !selectedPackage && <section className="booking-card booking-inline-state"><p>Gói khám trong liên kết không còn áp dụng. Hãy chọn gói khác.</p><button className="booking-button booking-button-primary" onClick={() => setStep(1)}>Chọn gói khám</button></section>}

      {step === 3 && selectedPackage && selectedStation && selectedSlot && <div className="booking-layout">
        <section className="booking-card booking-confirm-card">
          <div className="booking-card-heading"><div><h2>Xác nhận thông tin lịch khám</h2><p>Kiểm tra lại trước khi tạo phiếu đăng ký.</p></div><Check size={22} aria-hidden="true" /></div>
          <dl className="booking-confirm-list">
            <div><dt>Gói khám</dt><dd>{selectedPackage.name || selectedPackage.code}</dd></div>
            <div><dt>Trạm y tế</dt><dd>{selectedStation.name}<small>{selectedStation.address}</small></dd></div>
            <div><dt>Ngày khám</dt><dd>{displayDate(date)}</dd></div>
            <div><dt>Khung giờ</dt><dd>{selectedSlot.startTime.slice(0, 5)} – {selectedSlot.endTime.slice(0, 5)}</dd></div>
            <div><dt>Bác sĩ</dt><dd>{selectedSlot.doctorName}</dd></div>
          </dl>
          <label className="booking-confirm-check"><input type="checkbox" checked={confirmedDetails} onChange={(event) => setConfirmedDetails(event.target.checked)} />
            <span>Tôi xác nhận thông tin đăng ký trên là chính xác.</span></label>
          {bookingError && <p className="booking-error-banner" role="alert">{bookingError}</p>}
          <div className="booking-card-actions"><button className="booking-button booking-button-secondary" onClick={() => setStep(2)}><ArrowLeft size={16} />Quay lại</button>
            <button className="booking-button booking-button-primary" disabled={!confirmedDetails || !eligibility?.canBook || isSubmitting} onClick={handleBooking}>{isSubmitting ? "Đang tạo phiếu…" : "Xác nhận đặt lịch"}</button></div>
        </section>
        <aside className="booking-card booking-confirm-aside"><ShieldCheck size={24} /><h2>Điều kiện đã kiểm tra</h2>
          <p>{eligibility?.bhytVerified ? "Thẻ BHYT hợp lệ tại ngày khám." : "Thẻ BHYT chưa được xác minh."}</p>
          <p>{eligibility?.freeRightAvailable ? `Còn quyền khám miễn phí trong năm ${eligibility.entitlementYear}.` : `Không còn quyền khám miễn phí năm ${eligibility?.entitlementYear}.`}</p>
          <p>{eligibility?.hasActiveAppointment ? "Đang có lịch sàng lọc còn hiệu lực." : "Không có lịch sàng lọc khác còn hiệu lực."}</p>
          {!eligibility?.canBook && <div className="booking-warning-text">{eligibility?.blockers.join(" ") || "Không đủ điều kiện đăng ký."}</div>}
          <div className="booking-side-warning"><strong>Lưu ý</strong><span>Phiếu và mã QR chỉ được tạo sau khi hệ thống xác nhận điều kiện và chỉ tiêu.</span></div>
        </aside>
      </div>}
    </>}
    <div className="booking-page-footer"><MapPin size={14} aria-hidden="true" /> Chỉ hiển thị trạm và ca khám đã được khai báo trong hệ thống.</div>
  </section>;
}
