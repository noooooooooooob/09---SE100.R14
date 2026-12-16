import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import axiosClient from "../../../../services/api/axiosClient";
import type { Catalog } from "../../uc04_view_screening_packages/catalog/catalog";
import { useCatalogRequest } from "../../uc04_view_screening_packages/catalog/useCatalogRequest";
import type { AppointmentOptions } from "../booking/booking";
import "../booking/BookingPage.css";

function errorText(error: unknown) {
  if (!axios.isAxiosError(error) || !error.response?.data || typeof error.response.data !== "object") return "Không thể tải dữ liệu đặt lịch. Vui lòng thử lại.";
  const body = error.response.data as { message?: unknown; detail?: unknown };
  return typeof body.message === "string" ? body.message : typeof body.detail === "string" ? body.detail : "Không thể tải dữ liệu đặt lịch. Vui lòng thử lại.";
}
function tomorrow() { const d = new Date(); d.setDate(d.getDate()+1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }

export default function CitizenBookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const catalog = useCatalogRequest<Catalog>("/api/v1/citizen/packages");
  const [packageCode, setPackageCode] = useState(params.get("packageCode") ?? "");
  const [clinicId, setClinicId] = useState("");
  const [date, setDate] = useState(tomorrow());
  const [shiftId, setShiftId] = useState("");
  const [options, setOptions] = useState<AppointmentOptions | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const availablePackages = catalog.data?.packages ?? [];
  useEffect(() => { if (!packageCode && availablePackages.length) setPackageCode(availablePackages[0].code); }, [packageCode, availablePackages]);
  useEffect(() => {
    if (!packageCode) { setOptions(null); return; }
    const controller = new AbortController(); setLoadingOptions(true); setError(""); setShiftId("");
    axiosClient.get<AppointmentOptions>("/api/v1/citizen/appointments/options", { params: { packageCode, fromDate: date }, signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) { setOptions(response.data); setClinicId(current => response.data.clinics.some(item => item.id === current) ? current : response.data.clinics[0]?.id ?? ""); } })
      .catch(cause => { if (!controller.signal.aborted) setError(errorText(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoadingOptions(false); });
    return () => controller.abort();
  }, [packageCode, date]);
  const shifts = useMemo(() => options?.shifts.filter(item => item.clinicId === clinicId && item.date === date) ?? [], [options, clinicId, date]);
  useEffect(() => { if (!shifts.some(item => item.id === shiftId)) setShiftId(shifts[0]?.id ?? ""); }, [shifts, shiftId]);
  const selectedPackage = availablePackages.find(item => item.code === packageCode);
  const selectedClinic = options?.clinics.find(item => item.id === clinicId);
  const selectedShift = shifts.find(item => item.id === shiftId);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (!packageCode || !shiftId) { setError("Hãy chọn gói khám và khung giờ còn chỗ."); return; }
    setSaving(true);
    try {
      const response = await axiosClient.post("/api/v1/citizen/appointments", { packageCode, shiftId });
      setSuccess(`Đã tạo phiếu hẹn ${response.data.code}.`);
      window.setTimeout(() => navigate("/citizen/appointments", { replace: true, state: { createdCode: response.data.code } }), 700);
    } catch (cause) { setError(errorText(cause)); }
    finally { setSaving(false); }
  };
  if (catalog.loading) return <section className="booking-state">Đang tải danh mục gói khám…</section>;
  if (catalog.error) return <section className="booking-state" role="alert"><h1>Chưa tải được danh sách gói khám</h1><p>{catalog.error}</p><button type="button" onClick={catalog.retry}>Thử lại</button></section>;
  return <section className="booking-page" aria-labelledby="booking-title"><header className="booking-heading"><div><h1 id="booking-title">Đặt lịch khám</h1><p>Chọn gói phù hợp, trạm y tế và ca khám còn chỉ tiêu.</p></div></header>
    <form className="booking-grid" onSubmit={submit}><div className="booking-main-card">
      <ol className="booking-steps"><li className="done">01 · Gói khám</li><li className="active">02 · Thời gian</li><li>03 · Xác nhận</li></ol>
      <h2><CalendarDays size={18}/> Chọn lịch khám</h2>
      <label className="booking-field booking-field-wide"><span>Gói khám</span><select value={packageCode} onChange={event => setPackageCode(event.target.value)} required>{availablePackages.map(item => <option key={item.code} value={item.code}>{item.name || item.code}</option>)}</select></label>
      <label className="booking-field booking-field-wide"><span>Trạm y tế</span><select value={clinicId} onChange={event => setClinicId(event.target.value)} disabled={!options?.clinics.length} required>{options?.clinics.map(item => <option key={item.id} value={item.id}>{item.name || item.id}{item.area ? ` · ${item.area}` : ""}</option>)}</select></label>
      <label className="booking-field"><span>Ngày khám</span><input type="date" value={date} min={tomorrow()} onChange={event => setDate(event.target.value)} required/></label>
      <section className="booking-slots"><h3>Khung giờ còn trống</h3>{loadingOptions ? <p>Đang tải ca khám…</p> : shifts.length ? <div className="booking-slot-grid">{shifts.map(item=><label key={item.id} className={`booking-slot ${shiftId===item.id?"selected":""}`}><input type="radio" name="shift" value={item.id} checked={shiftId===item.id} onChange={()=>setShiftId(item.id)}/><strong>{item.startTime.slice(0,5)} – {item.endTime.slice(0,5)}</strong><small>Còn {item.remainingSeats} chỗ</small></label>)}</div> : <p className="booking-empty">Không có ca khám còn chỉ tiêu tại trạm vào ngày này. Hãy chọn ngày hoặc trạm khác.</p>}</section>
      {error && <p className="booking-error" role="alert">{error}</p>}{success && <p className="booking-success" role="status"><CheckCircle2 size={17}/>{success}</p>}
      <button className="booking-submit" type="submit" disabled={saving || loadingOptions || !shiftId}>{saving ? "Đang tạo phiếu…" : "Xác nhận đặt lịch"}</button>
    </div><aside className="booking-side-card"><h2>Điều kiện đăng ký</h2><p>Hệ thống kiểm tra gói phù hợp, quyền khám hằng năm, đối soát BHYT và chỉ tiêu ca khám trước khi tạo phiếu.</p><div className="booking-summary-line"><span>Gói khám</span><strong>{selectedPackage?.name || "Chưa chọn"}</strong></div><div className="booking-summary-line"><span>Trạm y tế</span><strong><MapPin size={14}/>{selectedClinic?.name || "Chưa chọn"}</strong>{selectedClinic?.address&&<small>{selectedClinic.address}</small>}</div><div className="booking-summary-line"><span>Ngày và giờ</span><strong>{date}{selectedShift?` · ${selectedShift.startTime.slice(0,5)} – ${selectedShift.endTime.slice(0,5)}`:" · Chưa chọn ca"}</strong></div><div className="booking-policy"><strong>Lưu ý</strong><p>Gateway S1 chưa được cấu hình. Khi xác nhận, hệ thống sẽ tạm dừng và không tạo phiếu cho đến khi đối soát BHYT thành công.</p></div></aside></form>
  </section>;
}
