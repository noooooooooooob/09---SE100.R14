import { useState } from 'react';
import type { FormEvent } from 'react';
import type { HealthStation } from '../../../types/doctorAccount';
import type { ExamQuota, SaveExamQuotaPayload } from '../../../types/examQuota';
import { createExamQuota, updateExamQuota } from '../services/examQuotaService';

interface Props {
  /** null = phân bổ mới, có giá trị = sửa chỉ tiêu đó. */
  quota: ExamQuota | null;
  stations: HealthStation[];
  stationsLoaded: boolean;
  onSaved: (saved: ExamQuota, wasEdit: boolean) => void;
  /** Chỉ dùng khi đang sửa: quay về chế độ phân bổ mới. */
  onCancel: () => void;
}

interface FormState {
  period: string;
  stationCode: string;
  limit: string;
  startDate: string;
  endDate: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

function initialState(q: ExamQuota | null): FormState {
  return {
    period: q?.period ?? '',
    stationCode: q?.stationCode ?? '',
    limit: q ? String(q.limit) : '',
    startDate: q?.startDate ?? '',
    endDate: q?.endDate ?? '',
  };
}

/** Cho phép gõ "1.200" hoặc "1,200". */
const digitsOnly = (s: string) => s.replace(/[.,\s]/g, '');

function validate(f: FormState, quota: ExamQuota | null): Errors {
  const e: Errors = {};
  const period = f.period.trim();
  if (!period) e.period = 'Đợt khám không được để trống';
  else if (period.length > 100) e.period = 'Đợt khám tối đa 100 ký tự';

  if (!f.stationCode) e.stationCode = 'Vui lòng chọn trạm y tế';

  const limit = digitsOnly(f.limit);
  if (!limit) e.limit = 'Số lượng hạn ngạch không được để trống';
  else if (!/^\d{1,7}$/.test(limit) || Number(limit) < 1 || Number(limit) > 1_000_000) {
    e.limit = 'Hạn ngạch phải là số nguyên từ 1 đến 1.000.000';
  } else if (quota && Number(limit) < quota.used) {
    e.limit = `Hạn ngạch không được nhỏ hơn số lượt đã dùng (${quota.used})`;
  }

  if (!f.startDate) e.startDate = 'Chọn từ ngày';
  if (!f.endDate) e.endDate = 'Chọn đến ngày';
  if (f.startDate && f.endDate && f.startDate > f.endDate) e.endDate = 'Đến ngày phải sau hoặc bằng từ ngày';
  return e;
}

export default function QuotaForm({ quota, stations, stationsLoaded, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<FormState>(() => initialState(quota));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = quota !== null;
  // Chỉ tiêu đã có lượt đặt thì không cho đổi trạm (backend cũng chặn).
  const stationLocked = isEdit && quota.used > 0;

  const set = (key: keyof FormState) => (ev: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: ev.target.value }));

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const found = validate(form, quota);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload: SaveExamQuotaPayload = {
      period: form.period.trim(),
      stationCode: form.stationCode,
      limit: Number(digitsOnly(form.limit)),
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
          <div className="mg-field">
            <input
              type="text"
              placeholder="Đợt khám... (VD: Quý 4/2026)"
              aria-label="Đợt khám"
              value={form.period}
              onChange={set('period')}
              aria-invalid={errors.period ? true : undefined}
              autoComplete="off"
            />
            {errors.period && <span className="mg-error">{errors.period}</span>}
          </div>

          <div className="mg-field">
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
          </div>

          <div className="mg-field">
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
            {isEdit && <span className="mg-label">Đã dùng: {quota.used} lượt.</span>}
            {errors.limit && <span className="mg-error">{errors.limit}</span>}
          </div>

          <div className="mg-date-row">
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-quota-start">
                Từ ngày
              </label>
              <input
                id="mg-quota-start"
                type="date"
                value={form.startDate}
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
                value={form.endDate}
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
