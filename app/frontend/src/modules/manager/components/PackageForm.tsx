import { useState } from 'react';
import type { FormEvent } from 'react';
import type { PackageGender, SaveScreeningPackagePayload, ScreeningPackage } from '../../../types/screeningPackage';
import { createScreeningPackage, updateScreeningPackage } from '../services/screeningPackageService';

/** Giống backend: "18-59", "18+", ">= 60", "< 18", "35" hoặc để trống / "Tất cả". */
const AGE_PATTERN = /^(?:\d{1,3}\s*[-–—]\s*\d{1,3}|(?:>=|<=|>|<|≥|≤)\s*\d{1,3}|\d{1,3}(?:\s*\+)?)$/;
const AGE_RANGE = /^(\d{1,3})\s*[-–—]\s*(\d{1,3})$/;
const MAX_TARGET_GROUPS_LENGTH = 500;

interface Props {
  /** null = tạo gói mới, có giá trị = sửa gói đó. */
  pkg: ScreeningPackage | null;
  onSaved: (saved: ScreeningPackage, wasEdit: boolean) => void;
  onCancel: () => void;
  /** Chỉ dùng khi sửa: mở hộp xác nhận ngừng áp dụng / áp dụng lại. */
  onToggleActive?: () => void;
}

interface FormState {
  name: string;
  ageRange: string;
  gender: PackageGender;
  targetGroups: string;
  cycleMonths: string;
  coverageLimit: string;
}
type Errors = Partial<Record<keyof FormState, string>>;

function initialState(pkg: ScreeningPackage | null): FormState {
  return {
    name: pkg?.name ?? '',
    ageRange: pkg?.ageRange ?? '',
    gender: pkg?.gender ?? 'ALL',
    targetGroups: pkg?.targetGroups?.join(';') ?? '',
    cycleMonths: pkg?.cycleMonths != null ? String(pkg.cycleMonths) : '',
    coverageLimit: pkg?.coverageLimit != null ? String(pkg.coverageLimit) : '',
  };
}

const trimNumber = (s: string) => s.trim();

function validate(f: FormState): Errors {
  const e: Errors = {};
  const name = f.name.trim();
  if (!name) e.name = 'Tên gói không được để trống';
  else if (name.length > 150) e.name = 'Tên gói tối đa 150 ký tự';

  const age = f.ageRange.trim().toLowerCase().replace(/ tuổi/g, '').replace(' đến ', '-')
    .replace(/^từ (\d+)-/, '$1-').replace(/^từ /, '>= ').replace(' trở lên','').replace(/^dưới /,'< ').replace(/^trên /,'> ');
  if (age && !['tất cả', 'tat ca'].includes(age.toLowerCase())) {
    const range = AGE_RANGE.exec(age);
    if (!AGE_PATTERN.test(age)) e.ageRange = 'Độ tuổi không hợp lệ. VD: 18-59, 18+, >= 60 hoặc để trống';
    else if (range && Number(range[1]) > Number(range[2])) e.ageRange = 'Số đầu phải nhỏ hơn hoặc bằng số sau';
  }

  if (f.targetGroups.trim().length > MAX_TARGET_GROUPS_LENGTH) {
    e.targetGroups = 'Nhóm đối tượng tối đa 500 ký tự';
  }

  const cycle = f.cycleMonths.trim();
  if (!cycle) e.cycleMonths = 'Chu kỳ khám không được để trống';
  else if (!/^\d+$/.test(cycle) || Number(cycle) < 1 || Number(cycle) > 600) {
    e.cycleMonths = 'Chu kỳ phải là số nguyên từ 1 đến 600 tháng';
  }

  const money = trimNumber(f.coverageLimit);
  if (!money) e.coverageLimit = 'Định mức chi trả không được để trống';
  else if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(money)) e.coverageLimit = 'Nhập tối đa 10 số nguyên và 2 số lẻ sau dấu chấm, không tách hàng nghìn';
  return e;
}

export default function PackageForm({ pkg, onSaved, onCancel, onToggleActive }: Props) {
  const [code, setCode] = useState(pkg?.code ?? "");
  const [active, setActive] = useState(pkg?.active ?? true);
  const [items, setItems] = useState((pkg?.indications ?? []).map(i => ({...i, price:String(i.price)})));
  const [form, setForm] = useState<FormState>(() => initialState(pkg));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = pkg !== null;
  const set = (key: keyof FormState) => (ev: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: ev.target.value }));

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (!pkg && code && !/^[\w-]{1,64}$/.test(code)) return setServerError("Mã gói không hợp lệ");
    if (form.gender === "UNKNOWN") return setServerError("Hãy xác nhận lại giới tính áp dụng");
    if (items.some(i => !i.name.trim() || !/^\d{1,10}(?:\.\d{1,2})?$/.test(i.price)))
      return setServerError("Nhập tên và đơn giá hợp lệ cho từng chỉ định, không tách hàng nghìn");
    const payload: SaveScreeningPackagePayload = {
      code: code || undefined, active,
      indications: items.map(i => ({ ...i, name:i.name.trim(), price:Number(i.price) })),
      name: form.name.trim(),
      ageRange: form.ageRange.trim(),
      gender: form.gender,
      targetGroups: form.targetGroups.trim(),
      cycleMonths: Number(form.cycleMonths.trim()),
      coverageLimit: Number(trimNumber(form.coverageLimit)),
    };

    setSubmitting(true);
    setServerError(null);
    try {
      const saved = pkg ? await updateScreeningPackage(pkg.code, payload) : await createScreeningPackage(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Không thể lưu gói khám');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mg-card mg-create" aria-labelledby="mg-pkg-form-title">
      <h2 id="mg-pkg-form-title" className="mg-create-title">
        {pkg ? `Sửa gói ${pkg.code}` : 'Tạo gói mới'}
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <div className="mg-form-grid">
          <label className="mg-field">Mã gói<input value={code} maxLength={64} placeholder="Để trống để tự tạo" disabled={isEdit} onChange={e=>setCode(e.target.value)} /></label>
          {!isEdit && <label className="mg-field">Trạng thái ban đầu<select value={String(active)} onChange={e=>setActive(e.target.value==="true")}><option value="true">Đang áp dụng</option><option value="false">Ngừng áp dụng</option></select></label>}
          <div className="mg-field">
            <input
              type="text"
              placeholder="Tên gói..."
              aria-label="Tên gói"
              value={form.name}
              onChange={set('name')}
              aria-invalid={errors.name ? true : undefined}
              autoComplete="off"
            />
            {errors.name && <span className="mg-error">{errors.name}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              placeholder="Độ tuổi áp dụng (VD: 18-59, 18+; để trống = tất cả)"
              aria-label="Độ tuổi áp dụng"
              value={form.ageRange}
              onChange={set('ageRange')}
              aria-invalid={errors.ageRange ? true : undefined}
              autoComplete="off"
            />
            {errors.ageRange && <span className="mg-error">{errors.ageRange}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              inputMode="numeric"
              placeholder="Chu kỳ khám (tháng)..."
              aria-label="Chu kỳ khám (tháng)"
              value={form.cycleMonths}
              onChange={set('cycleMonths')}
              aria-invalid={errors.cycleMonths ? true : undefined}
              autoComplete="off"
            />
            {errors.cycleMonths && <span className="mg-error">{errors.cycleMonths}</span>}
          </div>

          <div className="mg-field">
            <input
              type="text"
              inputMode="numeric"
              placeholder="Định mức chi trả (đ)..."
              aria-label="Định mức chi trả (đ)"
              value={form.coverageLimit}
              onChange={set('coverageLimit')}
              aria-invalid={errors.coverageLimit ? true : undefined}
              autoComplete="off"
            />
            {errors.coverageLimit && <span className="mg-error">{errors.coverageLimit}</span>}
          </div>

          <div className="mg-field">
            <label className="mg-label" htmlFor="mg-pkg-gender">
              Giới tính
            </label>
            <select id="mg-pkg-gender" value={form.gender} onChange={set('gender')}>
              <option value="ALL">Tất cả</option>
              <option value="NAM">Nam</option>
              <option value="NU">Nữ</option>
              <option value="KHAC">Khác</option><option value="NAM_NU">Nam/Nữ</option>
              {form.gender==="UNKNOWN" && <option value="UNKNOWN">Chưa xác định</option>}
            </select>
          </div>

          <div className="mg-field">
            <label className="mg-label" htmlFor="mg-pkg-groups">Nhóm đối tượng</label>
            <input
              id="mg-pkg-groups"
              type="text"
              placeholder="VD: Người cao tuổi; Người trưởng thành"
              value={form.targetGroups}
              onChange={set('targetGroups')}
              aria-describedby={errors.targetGroups ? 'mg-pkg-groups-error' : 'mg-pkg-groups-help'}
              aria-invalid={errors.targetGroups ? true : undefined}
              autoComplete="off"
            />
            <small className="mg-label" id="mg-pkg-groups-help">
              Ngăn cách các nhóm bằng dấu chấm phẩy. Để trống để áp dụng cho mọi nhóm.
            </small>
            {errors.targetGroups && <span id="mg-pkg-groups-error" className="mg-error">{errors.targetGroups}</span>}
          </div>
        </div>

        <div className="ql-items">
          <strong>Danh mục chỉ định ({items.length})</strong>
          {items.map((item,index) => {
            const change = (values: Partial<typeof item>) => setItems(items.map((v,j) => index===j ? {...v,...values} : v));
            return <div key={index} className="ql-item">
              <input aria-label="Tên chỉ định" placeholder="Tên chỉ định" value={item.name} maxLength={150} onChange={e=>change({name:e.target.value})}/>
              <input aria-label="Đơn giá" placeholder="Đơn giá" value={item.price} onChange={e=>change({price:e.target.value})}/>
              <label><input type="checkbox" checked={item.mandatory} onChange={e=>change({mandatory:e.target.checked})}/> Bắt buộc</label>
              <button type="button" className="mg-btn mg-btn-sm" onClick={()=>setItems(items.filter((_,j)=>j!==index))}>Bỏ</button>
            </div>;
          })}
          <button type="button" className="mg-btn" onClick={()=>setItems([...items,{name:"",price:"",mandatory:true}])}>+ Thêm chỉ định</button>
        </div>
        {serverError && (
          <div className="mg-alert mg-alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="mg-form-actions mg-actions-split">
          {isEdit && onToggleActive ? (
            <button
              type="button"
              className={`mg-btn ${pkg.active ? 'mg-btn-danger-outline' : ''}`}
              onClick={onToggleActive}
              disabled={submitting}
            >
              {pkg.active ? 'Ngừng áp dụng' : 'Áp dụng lại'}
            </button>
          ) : (
            <span />
          )}
          <span className="mg-actions-group">
            <button type="button" className="mg-btn" onClick={onCancel} disabled={submitting}>
              Hủy
            </button>
            <button type="submit" className="mg-btn mg-btn-dark" disabled={submitting}>
              {submitting ? 'Đang lưu…' : isEdit ? 'Lưu' : 'Tạo'}
            </button>
          </span>
        </div>
      </form>
    </section>
  );
}
