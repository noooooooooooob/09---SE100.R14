import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import axiosClient from "../../../../services/api/axiosClient";
import { cycleWaitLabel, type Catalog } from "../../uc04_view_screening_packages/catalog/catalog";
import { useCatalogRequest } from "../../uc04_view_screening_packages/catalog/useCatalogRequest";
import type { AppointmentOptions } from "../booking/booking";
import "../booking/BookingPage.css";

function errorText(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Không kết nối được máy chủ đặt lịch. Kiểm tra backend rồi thử lại.";

  const body = error.response.data as { message?: unknown; detail?: unknown; error?: unknown } | undefined;
  if (body && typeof body === "object") {
    if (typeof body.message === "string") return body.message;
    if (typeof body.detail === "string") return body.detail;
    if (typeof body.error === "string") return `${fallback} (HTTP ${error.response.status}: ${body.error})`;
  }
  return `${fallback} (HTTP ${error.response.status}).`;
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }

export default function CitizenBookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const catalog = useCatalogRequest<Catalog>("/api/v1/citizen/packages");
  const [packageCode, setPackageCode] = useState(params.get("packageCode") ?? "");
  const [clinicId, setClinicId] = useState("");
  const [date, setDate] = useState(today());
  const [shiftId, setShiftId] = useState("");
  const [options, setOptions] = useState<AppointmentOptions | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const availablePackages = catalog.data?.packages ?? [];
  const selectedPackage = availablePackages.find(item => item.code === packageCode);
  useEffect(() => {
    if (!packageCode && availablePackages.length) {
      setPackageCode((availablePackages.find(item => item.cycleAvailable && !item.bookingPending) ?? availablePackages[0]).code);
    }
  }, [packageCode, availablePackages]);
  useEffect(() => {
    if (catalog.loading) return;
    if (!packageCode || selectedPackage?.cycleAvailable === false || selectedPackage?.bookingPending) {
      setOptions(null); setLoadingOptions(false); setShiftId("");
      setError(selectedPackage?.bookingPending ? "Bạn đã có phiếu đặt gói này đang chờ khám. Hãy hoàn tất hoặc hủy lịch hiện tại trước khi đặt lại." : "");
      return;
    }
    const controller = new AbortController(); setLoadingOptions(true); setError(""); setShiftId("");
    axiosClient.get<AppointmentOptions>("/api/v1/citizen/appointments/options", { params: { packageCode, fromDate: date }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) { setOptions(response.data); setClinicId(current => response.data.clinics.some(item => item.id === current) ? current : response.data.clinics[0]?.id ?? ""); } })
      .catch(cause => { if (!controller.signal.aborted) setError(errorText(cause, "Không thể tải khung giờ đặt lịch. Vui lòng thử lại.")); })
      .finally(() => { if (!controller.signal.aborted) setLoadingOptions(false); });
    return () => controller.abort();
  }, [packageCode, date, catalog.loading, selectedPackage?.bookingPending, selectedPackage?.cycleAvailable]);
  const shifts = useMemo(() => options?.shifts.filter(item => item.clinicId === clinicId && item.date === date) ?? [], [options, clinicId, date]);
  useEffect(() => { if (!shifts.some(item => item.id === shiftId)) setShiftId(shifts[0]?.id ?? ""); }, [shifts, shiftId]);
  const selectedClinic = options?.clinics.find(item => item.id === clinicId);
  const selectedShift = shifts.find(item => item.id === shiftId);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (!packageCode || !shiftId) { setError("Hãy chọn gói khám và khung giờ còn chỗ."); return; }
    setSaving(true);
    try {
      const response = await axiosClient.post("/api/v1/citizen/appointments", { packageCode, shiftId });
      setSuccess(`Đã tạo phiếu hẹn ${response.data.code}. ${response.data.laKhamMienPhi ? "Lịch sử dụng lượt khám sàng lọc miễn phí năm nay." : "Lịch này không sử dụng lượt khám sàng lọc miễn phí."}`);
      window.setTimeout(() => navigate("/citizen/appointments", { replace: true, state: { createdCode: response.data.code } }), 700);
    } catch (cause) { setError(errorText(cause, "Không thể xác nhận đặt lịch. Vui lòng thử lại.")); }
    finally { setSaving(false); }
  };
  if (catalog.loading) return <section className="booking-state">Đang tải danh mục gói khám…</section>;
  if (catalog.error) return <section className="booking-state" role="alert"><h1>Chưa tải được danh sách gói khám</h1><p>{catalog.error}</p><button type="button" onClick={catalog.retry}>Thử lại</button></section>;
  return <section className="booking-page" aria-labelledby="booking-title"><header className="booking-heading"><div><h1 id="booking-title">Đặt lịch khám</h1><p>Chọn gói phù hợp, trạm y tế và ca khám còn chỗ.</p></div></header>
    <form className="booking-grid" onSubmit={submit}><div className="booking-main-card">
      <ol className="booking-steps"><li className="done">01 · Gói khám</li><li className="active">02 · Thời gian</li><li>03 · Xác nhận</li></ol>
      <h2><CalendarDays size={18}/> Chọn lịch khám</h2>
      <label className="booking-field booking-field-wide"><span>Gói khám</span><select value={packageCode} onChange={event => setPackageCode(event.target.value)} required>{availablePackages.map(item => <option key={item.code} value={item.code}>{item.name || item.code}{item.bookingPending ? " · Đang có lịch" : item.cycleAvailable ? "" : " · Chưa đến chu kỳ"}</option>)}</select></label>
      {selectedPackage?.bookingPending && <p className="booking-error" role="status">Bạn đã có phiếu đặt gói này đang chờ khám. Hãy hoàn tất hoặc hủy lịch hiện tại trước khi đặt lại.</p>}
      {selectedPackage && !selectedPackage.bookingPending && !selectedPackage.cycleAvailable && <p className="booking-error" role="status">{cycleWaitLabel(selectedPackage)}. Bạn chưa thể đặt lại gói này trong chu kỳ hiện tại.</p>}
      <label className="booking-field booking-field-wide"><span>Trạm y tế</span><select value={clinicId} onChange={event => setClinicId(event.target.value)} disabled={!options?.clinics.length} required>{options?.clinics.map(item => <option key={item.id} value={item.id}>{item.name || item.id}{item.area ? ` · ${item.area}` : ""}</option>)}</select></label>
      <label className="booking-field"><span>Ngày khám</span><input type="date" value={date} min={today()} onChange={event => setDate(event.target.value)} required/></label>
      <section className="booking-slots"><h3>Khung giờ còn trống</h3>{loadingOptions ? <p>Đang tải ca khám…</p> : shifts.length ? <div className="booking-slot-grid">{shifts.map(item=><label key={item.id} className={`booking-slot ${shiftId===item.id?"selected":""}`}><input type="radio" name="shift" value={item.id} checked={shiftId===item.id} onChange={()=>setShiftId(item.id)}/><strong>{item.startTime.slice(0,5)} – {item.endTime.slice(0,5)}</strong><small>Còn {item.remainingSeats} chỗ · {item.laKhamMienPhi ? "Dùng lượt miễn phí" : "Khám thường"}</small><small className="booking-slot-doctor">{item.doctorName ? `Bác sĩ: ${item.doctorName}` : "Chưa phân công bác sĩ"}</small></label>)}</div> : <p className="booking-empty">Không có ca khám còn chỗ tại trạm vào ngày này. Hãy chọn ngày hoặc trạm khác.</p>}</section>
      {selectedShift && <p className="booking-note" role="status">{selectedShift.laKhamMienPhi ? "Lịch này sẽ trừ 1 lượt khám sàng lọc miễn phí trong năm." : "Bạn đã dùng lượt khám sàng lọc miễn phí trong năm; lịch này vẫn được đặt và không dùng lượt miễn phí."}</p>}
      {error && <p className="booking-error" role="alert">{error}</p>}{success && <p className="booking-success" role="status"><CheckCircle2 size={17}/>{success}</p>}
      <button className="booking-submit" type="submit" disabled={saving || loadingOptions || !shiftId || selectedPackage?.cycleAvailable === false || selectedPackage?.bookingPending}>{saving ? "Đang tạo phiếu…" : "Xác nhận đặt lịch"}</button>
    </div><aside className="booking-side-card"><h2>Điều kiện đăng ký</h2><p>Nếu còn lượt, lịch dùng suất khám sàng lọc miễn phí. Nếu đã dùng lượt trong năm, hệ thống vẫn cho đặt lịch thường; lượt miễn phí không bị trừ thêm.</p><div className="booking-summary-line"><span>Gói khám</span><strong>{selectedPackage?.name || "Chưa chọn"}</strong></div><div className="booking-summary-line"><span>Trạm y tế</span><strong><MapPin size={14}/>{selectedClinic?.name || "Chưa chọn"}</strong>{selectedClinic?.address&&<small>{selectedClinic.address}</small>}</div><div className="booking-summary-line"><span>Ngày và giờ</span><strong>{date}{selectedShift?` · ${selectedShift.startTime.slice(0,5)} – ${selectedShift.endTime.slice(0,5)}`:" · Chưa chọn ca"}</strong></div></aside></form>
  </section>;
}
