import { AlertTriangle, CalendarPlus, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { HealthStation } from "../../../types/doctorAccount";
import type { ExamShift, ExamShiftInput, ShiftDoctor } from "../../../types/examShift";
import { todayInVietnam } from "../managerDate";
import { listShiftDoctors, saveExamShift } from "../services/examShiftService";

interface Props {
  shift?: ExamShift;
  initialDate: string;
  initialStation: string;
  stations: HealthStation[];
  onClose: () => void;
  onSaved: (shift: ExamShift, edited: boolean, message: string, partial: boolean) => void;
}

const periods = [
  { name:"Buổi sáng", times:["07:30–09:00","09:00–10:30","10:30–11:30"] },
  { name:"Buổi chiều", times:["13:30–15:00","15:00–16:30"] }
];

export default function ExamShiftDialog({ shift, initialDate, initialStation, stations, onClose, onSaved }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<ExamShiftInput>(() => ({
    stationCode: shift?.stationCode ?? initialStation,
    doctorId: shift?.doctorId ?? "",
    date: shift?.date ?? (initialDate < todayInVietnam() ? todayInVietnam() : initialDate),
    startTime: shift?.startTime?.slice(0, 5) ?? "",
    endTime: shift?.endTime?.slice(0, 5) ?? "",
  }));
  const [doctorResult, setDoctorResult] = useState<{ station: string; items: ShiftDoctor[]; error?: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const current = shift ? form.startTime + "–" + form.endTime : "";
  const existing = periods.some(p=>p.times.includes(current));
  const [selected,choose] = useState<string[]>(existing ? [current] : []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const stationCode = form.stationCode;
  const currentDoctors = doctorResult?.station === stationCode ? doctorResult : null;
  const eligibleDoctor = currentDoctors?.items.some((doctor) => doctor.id === form.doctorId);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (!stationCode) return;
    const request = new AbortController();
    void listShiftDoctors(stationCode, request.signal)
      .then((items) => { if (!request.signal.aborted) setDoctorResult({ station: stationCode, items }); })
      .catch((err: unknown) => {
        if (!request.signal.aborted) {
          setDoctorResult({ station: stationCode, items: [], error: err instanceof Error ? err.message : "Không tải được bác sĩ." });
        }
      });
    return () => request.abort();
  }, [stationCode, retry]);

  function change(field: keyof ExamShiftInput, value: string) {
    setError("");
    if (field === "stationCode") {
      setDoctorResult(null);
      setForm((current) => ({ ...current, stationCode: value, doctorId: "" }));
      return;
    }
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eligibleDoctor || saving) return;
    if(!selected.length) return setError("Vui lòng chọn khung giờ.");
    setError("");
    setSaving(true);
    const success:string[] = [];
    const failed:string[] = [];
    let last:ExamShift | undefined;
    for(const time of selected.slice().sort()) {
      const [startTime,endTime] = time.split("–");
      try {
        last = await saveExamShift({...form,startTime,endTime},shift?.id);
        success.push(time);
      } catch(err) {
        failed.push(time + " — " + (err instanceof Error ? err.message : "Không lưu được ca khám."));
      }
    }
    setSaving(false);
    if(!last) return setError(failed.join(" • "));
    const message = (shift?"Đã sửa ca ":"Đã tạo ca ") + success.join(", ") + ".";
    onSaved(last,!!shift,message + (failed.length ? " Chưa lưu " + failed.join(" • ") : ""),!!failed.length);
  }

  return (
    <dialog ref={dialogRef} className="manager-card exam-shift-dialog" aria-labelledby="exam-shift-dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
      <header className="manager-card-heading">
        <div>
          <h2 id="exam-shift-dialog-title">{shift ? "Sửa ca khám" : "Tạo ca khám"}</h2>
          <p>Chọn trạm và bác sĩ phụ trách. Giờ Việt Nam theo định dạng 24 giờ.</p>
        </div>
        <button type="button" className="manager-button secondary" aria-label="Đóng" disabled={saving} onClick={onClose}>
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <form className="exam-shift-form" onSubmit={(event) => void submit(event)}>
        <label className="manager-field">Trạm y tế
          <select value={stationCode} required disabled={saving} onChange={(event) => change("stationCode", event.target.value)}>
            <option value="">Chọn trạm y tế</option>
            {stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
          </select>
        </label>
        <label className="manager-field">Bác sĩ
          <select value={eligibleDoctor ? form.doctorId : ""} required disabled={saving || !currentDoctors?.items.length}
            onChange={(event) => change("doctorId", event.target.value)}>
            <option value="">{stationCode && !currentDoctors ? "Đang tải bác sĩ…" : "Chọn bác sĩ"}</option>
            {currentDoctors?.items.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>{doctor.name}{doctor.code ? ` · ${doctor.code}` : ""}</option>
            ))}
          </select>
        </label>
        {currentDoctors?.error && (
          <div className="manager-alert error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{currentDoctors.error}</span>
            <button className="mg-link" type="button" onClick={() => { setDoctorResult(null); setRetry((key) => key + 1); }}>Thử lại</button>
          </div>
        )}
        {currentDoctors && !currentDoctors.error && currentDoctors.items.length === 0 && (
          <p className="exam-shift-help" role="status">Trạm này chưa có tài khoản bác sĩ đang hoạt động.</p>
        )}
        {form.doctorId && currentDoctors?.items.length && !eligibleDoctor ? (
          <p className="exam-shift-help">Bác sĩ hiện tại không còn trong danh sách của trạm. Vui lòng chọn bác sĩ khác.</p>
        ) : null}
        <label className="manager-field">Ngày khám
          <input type="date" value={form.date} min={todayInVietnam()} required disabled={saving}
            onChange={(event) => change("date", event.target.value)} />
        </label>
        <fieldset className="mg-choices" disabled={saving}>
          <legend>Khung giờ khám *</legend>
          <small>{shift?"Chọn một khung giờ.":"Chọn một hoặc nhiều khung giờ. Mỗi khung tạo một ca riêng."}</small>
          {shift && !existing && <p role="status">Ca cũ {current} nằm ngoài các khung giờ chuẩn. Chọn giờ mới để lưu.</p>}
          {periods.map(period=><div key={period.name}>
            <h3>{period.name}</h3>
            <div className="mg-choice-grid">{period.times.map(time=>
              <label key={time}><input type={shift?"radio":"checkbox"} name="slot" checked={selected.includes(time)}
                onChange={e=>{setError("");choose(shift?[time]:e.target.checked?[...selected,time]:selected.filter(v=>v!==time));}}/>{time}</label>
            )}</div>
          </div>)}
        </fieldset>
        {error && <div className="manager-alert error" role="alert"><AlertTriangle size={16} aria-hidden="true" />{error}</div>}
        <footer className="exam-shift-dialog-actions">
          <button type="button" className="manager-button secondary" disabled={saving} onClick={onClose}>Hủy</button>
          <button type="submit" className="manager-button primary" disabled={saving || !eligibleDoctor || !selected.length}>
            {shift ? <Pencil size={16} aria-hidden="true" /> : <CalendarPlus size={16} aria-hidden="true" />}
            {saving ? "Đang lưu…" : "Lưu ca khám"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
