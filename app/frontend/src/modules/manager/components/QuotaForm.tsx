import { useState } from 'react';
import type { FormEvent } from 'react';
import type { HealthStation } from '../../../types/doctorAccount';
import type { ExamQuota, SaveExamQuotaPayload } from '../../../types/examQuota';
import { quotaUsage } from '../../../utils/quotaFormat';
import { createExamQuota, updateExamQuota } from '../services/examQuotaService';

interface Props {
  /** null = phân bổ mới, có giá trị = sửa chỉ tiêu đó. */
  quota: ExamQuota | null;
  stations: HealthStation[];
  stationsLoaded: boolean;
  supportsArea: boolean;
  onSaved: (saved: ExamQuota, wasEdit: boolean) => void;
  /** Chỉ dùng khi đang sửa: quay về chế độ phân bổ mới. */
  onCancel: () => void;
}

interface FormState {
  area: string;
  period: string;
  stationCode: string;
  limit: string;
  startDate: string;
  endDate: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

function initialState(q: ExamQuota | null): FormState {
  return {
    area: q?.area ?? '',
    period: q?.period ?? '',
    stationCode: q?.stationCode ?? '',
    limit: q ? String(q.limit) : '',
    startDate: q?.startDate ?? '',
    endDate: q?.endDate ?? '',
  };
}


const trimNumber = (s: string) => s.trim();

function validate(f: FormState, used: number | null): Errors {
  const e: Errors = {};
  const period = f.period.trim();
  if (!period) e.period = 'Đợt khám không được để trống';
  else if (period.length > 100) e.period = 'Đợt khám tối đa 100 ký tự';

  if (!f.stationCode) e.stationCode = 'Vui lòng chọn trạm y tế';

  const limit = trimNumber(f.limit);
  if (!limit) e.limit = 'Số lượng hạn ngạch không được để trống';
  else if (!/^\d{1,7}$/.test(limit) || Number(limit) < 1 || Number(limit) > 1_000_000) {
    e.limit = 'Hạn ngạch phải là số nguyên từ 1 đến 1.000.000';
  } else if (used !== null && Number(limit) < used) {
    e.limit = `Hạn ngạch không được nhỏ hơn số lượt đã dùng (${used})`;
  }

  if (!f.startDate) e.startDate = 'Chọn từ ngày';
  if (!f.endDate) e.endDate = 'Chọn đến ngày';
  if (f.startDate && f.endDate && f.startDate > f.endDate) e.endDate = 'Đến ngày phải sau hoặc bằng từ ngày';
  return e;
}

export default function QuotaForm({ quota, stations, stationsLoaded, supportsArea, onSaved, onCancel }: Props) {
  const [periodType,selectPeriod] = useState("custom");
  const [month,setMonth] = useState("");
  function fillPeriod(kind:string, value:string) {
    selectPeriod(kind);
    setMonth(value);
    if(kind==="custom") return;
    if(!value) {setForm(f=>({...f,period:"",startDate:"",endDate:""}));return;}
    const [year,m] = value.split("-").map(Number);
    const length = kind==="quarter"?3:1;
    const start = Math.floor((m-1)/length)*length+1;
    const pad = (n:number)=>String(n).padStart(2,"0");
    const last = start+length-1;
    setForm(f=>({...f,period:(length===3?"Quý "+Math.ceil(m/3):"Tháng "+pad(m))+"/"+year,
      startDate:value.slice(0,4)+"-"+pad(start)+"-01",
      endDate:value.slice(0,4)+"-"+pad(last)+"-"+new Date(Date.UTC(year,last,0)).getUTCDate()}));
  }
  const [form, setForm] = useState<FormState>(() => initialState(quota));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = quota !== null;
  // Chỉ tiêu đã có lượt đặt thì không cho đổi trạm (backend cũng chặn).
  const usage = quota ? quotaUsage(quota) : null;
  const stationLocked = usage !== null && usage.used !== 0;

  const set = (key: keyof FormState) => (ev: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: ev.target.value }));

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (usage?.used === null) return;
    const found = validate(form, usage?.used ?? null);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload: SaveExamQuotaPayload = {
      ...(supportsArea ? { area: form.area.trim() } : {}),
      period: form.period.trim(),
      stationCode: form.stationCode,
      limit: Number(trimNumber(form.limit)),
      startDate: form.startDate,
      endDate: form.endDate,
    };

    setSubmitting(true);
    setServerError(null);
    try {
      const saved = quota ? await updateExamQuota(quota.id, payload) : await createExamQuota(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Không thể lưu chỉ tiêu');
    } finally {
      setSubmitting(false);
    }
  }

  const stationPlaceholder = !stationsLoaded
    ? 'Đang tải danh sách trạm…'
    : stations.length === 0
      ? 'Chưa có danh sách trạm y tế'
      : 'Trạm y tế...';

  return (
    <section className="mg-card mg-create" aria-labelledby="mg-quota-form-title">
      <h2 id="mg-quota-form-title" className="mg-create-title">
        {isEdit ? 'Sửa chỉ tiêu' : 'Phân bổ chỉ tiêu'}
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="mg-stack">
          {!stationLocked && <>
            <label className="mg-field">Kỳ phân bổ
              <select value={periodType} onChange={e=>fillPeriod(e.target.value,month)}>
                <option value="custom">Tùy chọn ngày</option><option value="month">Theo tháng</option><option value="quarter">Theo quý</option>
              </select></label>
            {periodType!=="custom" && <label className="mg-field">{periodType==="quarter"?"Chọn một tháng trong quý":"Tháng áp dụng"} *
              <input type="month" value={month} onChange={e=>fillPeriod(periodType,e.target.value)}/></label>}
          </>}
          <label className="mg-field">Đợt khám *
            <input
              type="text"
              placeholder="Đợt khám... (VD: Quý 4/2026)"
              aria-label="Đợt khám"
              value={form.period} readOnly={periodType!=="custom"}
              onChange={set('period')}
              aria-invalid={errors.period ? true : undefined}
              autoComplete="off"
            />
            {errors.period && <span className="mg-error">{errors.period}</span>}
          </label>

          <label className="mg-field">Trạm y tế *
            <select
              aria-label="Trạm y tế"
              value={form.stationCode}
              onChange={set('stationCode')}
              disabled={stations.length === 0 || stationLocked}
              aria-invalid={errors.stationCode ? true : undefined}
            >
              <option value="">{stationPlaceholder}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {stationLocked && <span className="mg-label">Chỉ tiêu đã có lượt đặt lịch nên không đổi được trạm.</span>}
            {errors.stationCode && <span className="mg-error">{errors.stationCode}</span>}
          </label>

          <label className="mg-field">Số lượng hạn ngạch *
            <input
              type="text"
              inputMode="numeric"
              placeholder="Số lượng hạn ngạch..."
              aria-label="Số lượng hạn ngạch"
              value={form.limit}
              onChange={set('limit')}
              aria-invalid={errors.limit ? true : undefined}
              autoComplete="off"
            />
            {usage && (
              <span className="mg-label">
                {usage.verified ? <>Có {usage.used} phiếu chưa hủy.</> : <>Đã dùng theo bộ đếm {usage.used} lượt.</>}
                {usage.mismatch && ' Lưu để đồng bộ bộ đếm.'}
              </span>
            )}
            {errors.limit && <span className="mg-error">{errors.limit}</span>}
          </label>

          {supportsArea && (
            <label className="mg-field">Thôn, tổ (để trống nếu toàn trạm)
              <input value={form.area} maxLength={120} disabled={stationLocked} onChange={set("area")} />
            </label>
          )}
          <div className="mg-date-row">
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-quota-start">
                Từ ngày
              </label>
              <input
                id="mg-quota-start"
                type="date"
                disabled={stationLocked || periodType!=="custom"} value={form.startDate}
                onChange={set('startDate')}
                aria-invalid={errors.startDate ? true : undefined}
              />
              {errors.startDate && <span className="mg-error">{errors.startDate}</span>}
            </div>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-quota-end">
                Đến ngày
              </label>
              <input
                id="mg-quota-end"
                type="date"
                disabled={stationLocked || periodType!=="custom"} value={form.endDate}
                min={form.startDate || undefined}
                onChange={set('endDate')}
                aria-invalid={errors.endDate ? true : undefined}
              />
              {errors.endDate && <span className="mg-error">{errors.endDate}</span>}
            </div>
          </div>
        </div>

        {serverError && (
          <div className="mg-alert mg-alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="mg-form-actions">
          {isEdit && (
            <button type="button" className="mg-btn" onClick={onCancel} disabled={submitting}>
              Hủy
            </button>
          )}
          <button type="submit" className="mg-btn mg-btn-dark" disabled={submitting}>
            {submitting ? 'Đang lưu…' : 'Lưu chỉ tiêu'}
          </button>
        </div>
      </form>
    </section>
  );
}
