import "../pages/ManagerOperations.css";
import { useState } from "react";
import type { FormEvent } from "react";
import type {
  PackageGender,
  SaveScreeningPackagePayload,
  ScreeningPackage,
} from "../../../types/screeningPackage";
import { useManagerQuery } from "../hooks/useManagerQuery";
import {
  type ServiceDefinition,
  loadPackageCatalog,
  createScreeningPackage,
  updateScreeningPackage,
} from "../services/screeningPackageService";

/** Giống backend: "18-59", "18+", ">= 60", "< 18", "35" hoặc để trống / "Tất cả". */
const AGE_PATTERN =
  /^(?:\d{1,3}\s*[-–—]\s*\d{1,3}|(?:>=|<=|>|<|≥|≤)\s*\d{1,3}|\d{1,3}(?:\s*\+)?)$/;
const AGE_RANGE = /^(\d{1,3})\s*[-–—]\s*(\d{1,3})$/;
const MAX_TARGET_GROUPS_LENGTH = 500;

const resultLabels: Record<ServiceDefinition["resultType"], string> = {
  NUMBER: "Số",
  MULTI_VALUE: "Nhiều thông số",
  TEXT: "Văn bản",
  CHOICE: "Lựa chọn",
  UNSPECIFIED: "Chưa quy định",
};

function key(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[_\s]+/g, " ")
    .trim();
}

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
    name: pkg?.name ?? "",
    ageRange: pkg?.ageRange ?? "",
    gender: pkg?.gender ?? "ALL",
    targetGroups: pkg?.targetGroups?.join(";") ?? "",
    cycleMonths: pkg?.cycleMonths != null ? String(pkg.cycleMonths) : "",
    coverageLimit: pkg?.coverageLimit != null ? String(pkg.coverageLimit) : "",
  };
}

const trimNumber = (s: string) => s.trim();

function validate(f: FormState): Errors {
  const e: Errors = {};
  const name = f.name.trim();
  if (!name) e.name = "Tên gói không được để trống";
  else if (name.length > 150) e.name = "Tên gói tối đa 150 ký tự";

  const age = f.ageRange
    .trim()
    .toLowerCase()
    .replace(/ tuổi/g, "")
    .replace(" đến ", "-")
    .replace(/^từ (\d+)-/, "$1-")
    .replace(/^từ /, ">= ")
    .replace(" trở lên", "")
    .replace(/^dưới /, "< ")
    .replace(/^trên /, "> ");
  if (age && !["tất cả", "tat ca"].includes(age.toLowerCase())) {
    const range = AGE_RANGE.exec(age);
    if (!AGE_PATTERN.test(age))
      e.ageRange = "Độ tuổi không hợp lệ. VD: 18-59, 18+, >= 60 hoặc để trống";
    else if (range && Number(range[1]) > Number(range[2]))
      e.ageRange = "Số đầu phải nhỏ hơn hoặc bằng số sau";
  }

  if (f.targetGroups.trim().length > MAX_TARGET_GROUPS_LENGTH) {
    e.targetGroups = "Nhóm đối tượng tối đa 500 ký tự";
  }

  const cycle = f.cycleMonths.trim();
  if (!cycle) e.cycleMonths = "Chu kỳ khám không được để trống";
  else if (!/^\d+$/.test(cycle) || Number(cycle) < 1 || Number(cycle) > 600) {
    e.cycleMonths = "Chu kỳ phải là số nguyên từ 1 đến 600 tháng";
  }

  const money = trimNumber(f.coverageLimit);
  if (!money) e.coverageLimit = "Định mức chi trả không được để trống";
  else if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(money))
    e.coverageLimit =
      "Nhập tối đa 10 số nguyên và 2 số lẻ sau dấu chấm, không tách hàng nghìn";
  return e;
}

export default function PackageForm({
  pkg,
  onSaved,
  onCancel,
  onToggleActive,
}: Props) {
  const catalog = useManagerQuery(loadPackageCatalog);
  const [search, find] = useState("");
  const [code, setCode] = useState(pkg?.code ?? "");
  const [active, setActive] = useState(pkg?.active ?? true);
  const [items, setItems] = useState(
    (pkg?.indications ?? []).map((i) => ({ ...i, price: String(i.price) })),
  );
  const [form, setForm] = useState<FormState>(() => initialState(pkg));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = pkg !== null;
  const groups = form.targetGroups.split(";").filter(Boolean);
  const options = new Map<
    string,
    { name: string; service?: ServiceDefinition }
  >();
  for (const service of catalog.data?.services ?? []) {
    options.set(key(service.name), { name: service.name, service });
  }
  // Dòng cũ chưa có mã dịch vụ chỉ hiển thị khi sửa đúng gói chứa nó.
  for (const item of pkg?.indications ?? []) {
    const k = key(item.name);
    if (!options.has(k)) options.set(k, { name: item.name });
  }
  const query = key(search);
  const visibleOptions = [...options].filter(
    ([k, { service }]) =>
      k.includes(query) || key(service?.code ?? "").includes(query),
  );
  const duplicated =
    new Set(items.map((i) => key(i.name))).size !== items.length;
  const set = (key: keyof FormState) => (ev: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: ev.target.value }));

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!catalog.data) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setServerError(null);
    if (active && !items.length)
      return setServerError("Gói đang áp dụng cần ít nhất một chỉ định.");
    if (duplicated)
      return setServerError(
        "Gói có chỉ định trùng. Hãy bỏ chọn và chọn lại chỉ định đó.",
      );
    if (!pkg && code && !/^[\w-]{1,64}$/.test(code))
      return setServerError("Mã gói không hợp lệ");
    if (form.gender === "UNKNOWN")
      return setServerError("Hãy xác nhận lại giới tính áp dụng");
    const invalidItem = items.find(
      (i) => !i.name.trim() || !/^\d{1,10}(?:\.\d{1,2})?$/.test(i.price),
    );
    if (invalidItem) {
      find("");
      return setServerError(
        `Kiểm tra đơn giá của “${invalidItem.name}”. Nhập tối đa 10 chữ số và 2 số lẻ sau dấu chấm, không tách hàng nghìn.`,
      );
    }
    const payload: SaveScreeningPackagePayload = {
      code: code || undefined,
      active,
      indications: items.map((i) => ({
        ...i,
        name: i.name.trim(),
        price: Number(i.price),
      })),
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
      const saved = pkg
        ? await updateScreeningPackage(pkg.code, payload)
        : await createScreeningPackage(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Không thể lưu gói khám",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="mg-card mg-create ops-package"
      aria-labelledby="mg-pkg-form-title"
    >
      <h2 id="mg-pkg-form-title" className="mg-create-title">
        {pkg ? `Sửa gói ${pkg.code} – ${pkg.name}` : "Tạo gói mới"}
      </h2>
      <form onSubmit={handleSubmit} noValidate>
        <h3 className="ops-section-title">1. Thông tin gói</h3>
        <div className="mg-form-grid">
          <label className="mg-field">
            Mã gói
            <input
              value={code}
              maxLength={64}
              placeholder="Để trống để tự tạo"
              disabled={isEdit}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          {!isEdit && (
            <label className="mg-field">
              Trạng thái ban đầu
              <select
                value={String(active)}
                onChange={(e) => setActive(e.target.value === "true")}
              >
                <option value="true">Đang áp dụng</option>
                <option value="false">Ngừng áp dụng</option>
              </select>
            </label>
          )}
          <label className="mg-field">
            Tên gói *
            <input
              type="text"
              placeholder="Tên gói..."
              aria-label="Tên gói"
              required
              value={form.name}
              onChange={set("name")}
              aria-invalid={errors.name ? true : undefined}
              autoComplete="off"
            />
            {errors.name && <span className="mg-error">{errors.name}</span>}
          </label>

          <label className="mg-field">
            Chu kỳ khám (tháng) *
            <input
              type="text"
              inputMode="numeric"
              placeholder="Chu kỳ khám (tháng)..."
              aria-label="Chu kỳ khám (tháng)"
              required
              value={form.cycleMonths}
              onChange={set("cycleMonths")}
              aria-invalid={errors.cycleMonths ? true : undefined}
              autoComplete="off"
            />
            {errors.cycleMonths && (
              <span className="mg-error">{errors.cycleMonths}</span>
            )}
          </label>

          <label className="mg-field">
            Định mức chi trả (đ) *
            <input
              type="text"
              inputMode="numeric"
              placeholder="Định mức chi trả (đ)..."
              aria-label="Định mức chi trả (đ)"
              required
              value={form.coverageLimit}
              onChange={set("coverageLimit")}
              aria-invalid={errors.coverageLimit ? true : undefined}
              autoComplete="off"
            />
            <small className="mg-label">
              Nhập bằng đồng, không tách hàng nghìn.
            </small>
            {errors.coverageLimit && (
              <span className="mg-error">{errors.coverageLimit}</span>
            )}
          </label>
        </div>
        <h3 className="ops-section-title">2. Đối tượng áp dụng</h3>
        <div className="mg-form-grid">
          <label className="mg-field">
            Độ tuổi áp dụng
            <input
              type="text"
              placeholder="Độ tuổi áp dụng (VD: 18-59, 18+; để trống = tất cả)"
              aria-label="Độ tuổi áp dụng"
              value={form.ageRange}
              onChange={set("ageRange")}
              aria-invalid={errors.ageRange ? true : undefined}
              autoComplete="off"
            />
            {errors.ageRange && (
              <span className="mg-error">{errors.ageRange}</span>
            )}
          </label>

          <div className="mg-field">
            <label className="mg-label" htmlFor="mg-pkg-gender">
              Giới tính
            </label>
            <select
              id="mg-pkg-gender"
              value={form.gender}
              onChange={set("gender")}
            >
              <option value="ALL">Tất cả</option>
              <option value="NAM">Nam</option>
              <option value="NU">Nữ</option>
              <option value="KHAC">Khác</option>
              <option value="NAM_NU">Nam/Nữ</option>
              {form.gender === "UNKNOWN" && (
                <option value="UNKNOWN">Chưa xác định</option>
              )}
            </select>
          </div>
        </div>
        <fieldset className="mg-choices" disabled={submitting}>
          <legend>Nhóm đối tượng</legend>
          <p className="mg-label">
            Không chọn nhóm nào nếu gói áp dụng cho tất cả.
          </p>
          <div className="mg-choice-grid">
            {(catalog.data?.groups ?? groups).map((g) => (
              <label key={g}>
                <input
                  type="checkbox"
                  checked={groups.includes(g)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      targetGroups: (e.target.checked
                        ? [...groups, g]
                        : groups.filter((v) => v !== g)
                      ).join(";"),
                    })
                  }
                />
                {g}
              </label>
            ))}
          </div>
          {errors.targetGroups && (
            <span className="mg-error">{errors.targetGroups}</span>
          )}
        </fieldset>
        <fieldset className="mg-choices" disabled={submitting}>
          <legend>
            3. Chỉ định &amp; giá – đã chọn ({items.length}){active && " *"}
          </legend>
          <p className="mg-label">
            Gói đang áp dụng cần ít nhất một chỉ định. Nhập đơn giá bằng đồng,
            không tách hàng nghìn. Ví dụ 125000.
          </p>
          {catalog.loading && <p>Đang tải danh mục…</p>}
          {catalog.error && (
            <p role="alert">
              {catalog.error}{" "}
              <button
                type="button"
                className="mg-link"
                onClick={catalog.refresh}
              >
                Thử lại
              </button>
            </p>
          )}
          {catalog.data && !catalog.data.services?.length && (
            <p role="alert" className="mg-error">
              Chưa có chỉ định đang áp dụng. Hãy thêm hoặc áp dụng lại ở màn
              Quản lý chỉ định.
            </p>
          )}
          <input
            type="search"
            placeholder="Tìm theo mã dịch vụ hoặc tên chỉ định"
            aria-label="Tìm chỉ định"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          {duplicated && (
            <p role="alert" className="mg-error">
              Gói có chỉ định trùng. Hãy bỏ chọn và chọn lại chỉ định đó.
            </p>
          )}
          <div className="mg-catalog">
            {visibleOptions.map(([k, { name, service }]) => {
              const item = items.find((i) => key(i.name) === k);
              const update = (patch: {
                price?: string;
                mandatory?: boolean;
              }) => {
                setServerError(null);
                setItems(
                  items.map((i) => (i === item ? { ...i, ...patch } : i)),
                );
              };
              return (
                <div className="mg-indication" key={k}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!item}
                      onChange={(e) => {
                        setServerError(null);
                        if (!e.target.checked)
                          setItems(items.filter((i) => key(i.name) !== k));
                        else {
                          const old = pkg?.indications.find(
                            (i) => key(i.name) === k,
                          );
                          setItems([
                            ...items,
                            old
                              ? { ...old, price: String(old.price) }
                              : {
                                  name,
                                  serviceCode: service?.code,
                                  price: "",
                                  mandatory: true,
                                },
                          ]);
                        }
                      }}
                      aria-label={service ? service.code + " " + name : name}
                    />
                    <span>
                      {service && (
                        <strong className="mg-service-code">
                          {service.code}
                        </strong>
                      )}
                      {name}
                      <small className="mg-label">
                        {service
                          ? "Kiểu kết quả · " + resultLabels[service.resultType]
                          : "Chỉ định cũ hoặc đã ngừng áp dụng"}
                      </small>
                      {item?.id && (
                        <small className="mg-label">
                          Mã chỉ định trong gói · {item.id}
                        </small>
                      )}
                    </span>
                  </label>
                  {item && (
                    <>
                      <label className="mg-field">
                        Loại
                        <select
                          aria-label={"Loại " + name}
                          value={String(item.mandatory)}
                          onChange={(e) =>
                            update({ mandatory: e.target.value === "true" })
                          }
                        >
                          <option value="true">Bắt buộc</option>
                          <option value="false">Khuyến nghị</option>
                        </select>
                      </label>
                      <label className="mg-field">
                        Đơn giá (đ) *
                        <input
                          required
                          inputMode="decimal"
                          aria-label={"Đơn giá " + name}
                          value={item.price}
                          onChange={(e) => update({ price: e.target.value })}
                        />
                      </label>
                    </>
                  )}
                </div>
              );
            })}
            {!!catalog.data?.services?.length && !visibleOptions.length && (
              <p>Không tìm thấy chỉ định.</p>
            )}
          </div>
        </fieldset>
        {serverError && (
          <div className="mg-alert mg-alert-error" role="alert">
            {serverError}
          </div>
        )}

        <div className="mg-form-actions mg-actions-split ops-sticky-actions">
          {isEdit && onToggleActive ? (
            <button
              type="button"
              className={`mg-btn ${pkg.active ? "mg-btn-danger-outline" : ""}`}
              onClick={() =>
                !pkg.active && !pkg.indications?.length
                  ? setServerError(
                      "Hãy thêm chỉ định và lưu trước khi áp dụng lại.",
                    )
                  : onToggleActive()
              }
              disabled={submitting}
            >
              {pkg.active ? "Ngừng áp dụng" : "Áp dụng lại"}
            </button>
          ) : (
            <span />
          )}
          <span className="mg-actions-group">
            <button
              type="button"
              className="manager-button secondary"
              onClick={onCancel}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="manager-button primary"
              disabled={submitting || !catalog.data || duplicated}
            >
              {submitting ? "Đang lưu…" : isEdit ? "Lưu" : "Tạo"}
            </button>
          </span>
        </div>
      </form>
    </section>
  );
}
