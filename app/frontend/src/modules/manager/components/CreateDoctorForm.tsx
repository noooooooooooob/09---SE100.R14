import { useState } from 'react';
import type { FormEvent } from 'react';
import type { CreateDoctorAccountPayload, DoctorAccount, HealthStation } from '../../../types/doctorAccount';
import { createDoctorAccount } from '../services/doctorAccountService';

/** Giống @Pattern ở CreateDoctorAccountRequest: 0xxxxxxxxx, 84xxxxxxxxx hoặc +84xxxxxxxxx. */
const PHONE_REGEX = /^(\+?84|0)\d{9}$/;

interface Props {
  stations: HealthStation[];
  stationsLoaded: boolean;
  onCreated: (account: DoctorAccount) => void;
}

interface FormState {
  fullName: string;
  phoneNumber: string;
  maBacSi: string;
  soChungChi: string;
  chuyenKhoa: string;
  maTram: string;
  password: string;
}

const EMPTY: FormState = {
  fullName: '',
  phoneNumber: '',
  maBacSi: '',
  soChungChi: '',
  chuyenKhoa: '',
  maTram: '',
  password: '',
};
type Errors = Partial<Record<keyof FormState, string>>;

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.fullName.trim()) e.fullName = 'Họ tên không được để trống';
  else if (f.fullName.trim().length > 120) e.fullName = 'Họ tên tối đa 120 ký tự';

  const phone = f.phoneNumber.trim();
  if (!phone) e.phoneNumber = 'Số điện thoại không được để trống';
  else if (!PHONE_REGEX.test(phone)) e.phoneNumber = 'Số điện thoại không đúng định dạng';

  if (!f.maBacSi.trim()) e.maBacSi = 'Mã bác sĩ không được để trống';
  else if (f.maBacSi.trim().length > 50) e.maBacSi = 'Mã bác sĩ tối đa 50 ký tự';

  if (!f.soChungChi.trim()) e.soChungChi = 'Số chứng chỉ hành nghề không được để trống';
  else if (f.soChungChi.trim().length > 50) e.soChungChi = 'Số chứng chỉ tối đa 50 ký tự';

  if (!f.chuyenKhoa.trim()) e.chuyenKhoa = 'Chuyên khoa không được để trống';
  else if (f.chuyenKhoa.trim().length > 100) e.chuyenKhoa = 'Chuyên khoa tối đa 100 ký tự';

  if (!f.maTram) e.maTram = 'Vui lòng chọn trạm y tế';

  // BCrypt giới hạn theo byte, giống validateBcryptPassword ở backend.
  const bytes = new TextEncoder().encode(f.password).length;
  if (Array.from(f.password).length < 8 || bytes > 72) e.password = 'Cần ít nhất 8 ký tự, tối đa 72 byte UTF-8';
  return e;
}

export default function CreateDoctorForm({ stations, stationsLoaded, onCreated }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof FormState) => (ev: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: ev.target.value }));

  function reset() {
    setForm(EMPTY);
    setErrors({});
    setServerError(null);
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload: CreateDoctorAccountPayload = {
      fullName: form.fullName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      maBacSi: form.maBacSi.trim(),
      soChungChi: form.soChungChi.trim(),
      chuyenKhoa: form.chuyenKhoa.trim(),
      maTram: form.maTram,
      password: form.password,
    };

    setSubmitting(true);
    setServerError(null);
    try {
      const created = await createDoctorAccount(payload);
      reset();
      onCreated(created);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Không thể tạo tài khoản');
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
    <section className="mg-card mg-create" aria-labelledby="mg-create-title">
      <h2 id="mg-create-title" className="mg-create-title">
        Tạo tài khoản mới
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="mg-form-grid">
          <div className="mg-field">
            <input
              type="text"
              placeholder="Họ và tên..."
              aria-label="Họ và tên"
              value={form.fullName}
              onChange={set('fullName')}
              aria-invalid={errors.fullName ? true : undefined}
              autoComplete="off"
            />
            {errors.fullName && <span className="mg-error">{errors.fullName}</span>}
          </div>

          <div className="mg-field">
            <input
              type="tel"
              inputMode="tel"
              placeholder="Số điện thoại..."
              aria-label="Số điện thoại"
              value={form.phoneNumber}
              onChange={set('phoneNumber')}
              aria-invalid={errors.phoneNumber ? true : undefined}
              autoComplete="off"
            />
            {errors.phoneNumber && <span className="mg-error">{errors.phoneNumber}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              placeholder="Mã bác sĩ..."
              aria-label="Mã bác sĩ"
              value={form.maBacSi}
              onChange={set('maBacSi')}
              aria-invalid={errors.maBacSi ? true : undefined}
              autoComplete="off"
            />
            {errors.maBacSi && <span className="mg-error">{errors.maBacSi}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              placeholder="Số chứng chỉ hành nghề..."
              aria-label="Số chứng chỉ hành nghề"
              value={form.soChungChi}
              onChange={set('soChungChi')}
              aria-invalid={errors.soChungChi ? true : undefined}
              autoComplete="off"
            />
            {errors.soChungChi && <span className="mg-error">{errors.soChungChi}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              placeholder="Chuyên khoa..."
              aria-label="Chuyên khoa"
              value={form.chuyenKhoa}
              onChange={set('chuyenKhoa')}
              aria-invalid={errors.chuyenKhoa ? true : undefined}
              autoComplete="off"
            />
            {errors.chuyenKhoa && <span className="mg-error">{errors.chuyenKhoa}</span>}
          </div>

          <div className="mg-field">
            <select
              aria-label="Trạm y tế"
              value={form.maTram}
              onChange={set('maTram')}
              disabled={stations.length === 0}
              aria-invalid={errors.maTram ? true : undefined}
            >
              <option value="">{stationPlaceholder}</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.maTram && <span className="mg-error">{errors.maTram}</span>}
          </div>

          <div className="mg-field">
            <input
              type="password"
              placeholder="Mật khẩu..."
              aria-label="Mật khẩu"
              value={form.password}
              onChange={set('password')}
              aria-invalid={errors.password ? true : undefined}
              autoComplete="new-password"
            />
            {errors.password && <span className="mg-error">{errors.password}</span>}
          </div>
        </div>

        {serverError && (
          <div className="mg-alert mg-alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="mg-form-actions">
          <button type="button" className="mg-btn" onClick={reset} disabled={submitting}>
            Hủy
          </button>
          <button type="submit" className="mg-btn mg-btn-dark" disabled={submitting}>
            {submitting ? 'Đang tạo…' : 'Tạo'}
          </button>
        </div>
      </form>
    </section>
  );
}
