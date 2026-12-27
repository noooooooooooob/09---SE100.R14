import { useEffect, useRef, useState } from "react";
import { http } from "../../../services/http";
import { useAction, useManagerQuery } from "../hooks/useManagerQuery";
import { Feedback } from "../components/ManagerTools";
import type { ServiceDefinition } from "../services/screeningPackageService";

import StatusBadge from "../components/StatusBadge";
import "./ManagerOperations.css";
import "./IndicationConfirm.css";

type Entry = ServiceDefinition & { active: boolean };
const ROOT = "/api/v1/manager/indications";
const load = () => http<{ services: Entry[]; canEdit: boolean }>(ROOT);
const labels: Record<Entry["resultType"], string> = {
  NUMBER: "Số",
  MULTI_VALUE: "Nhiều thông số",
  TEXT: "Văn bản",
  CHOICE: "Lựa chọn",
  UNSPECIFIED: "Chưa quy định",
};

export default function IndicationCatalogPage() {
  const catalog = useManagerQuery(load);
  const action = useAction();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [editor, edit] = useState<Entry | null | undefined>();
  const [target, setTarget] = useState<Entry | null>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = confirmRef.current;
    if (target && dialog && !dialog.open) dialog.showModal();
    if (!target && dialog?.open) dialog.close();
  }, [target]);
  const rows =
    catalog.data?.services.filter(
      (r) =>
        (!filter || String(r.active) === filter) &&
        (r.code + " " + r.name)
          .toLocaleLowerCase("vi-VN")
          .includes(search.trim().toLocaleLowerCase("vi-VN")),
    ) ?? [];
  const canEdit = catalog.data?.canEdit === true;
  const route = (code: string) => ROOT + "/" + encodeURIComponent(code);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editor !== undefined)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editor]);
  return (
    <section className="manager-page ql-work ops-page">
      <header className="manager-page-heading">
        <div>
          <h1>Quản lý chỉ định</h1>
          <p>
            Danh mục dùng chung cho gói khám. Đơn giá được thiết lập theo từng
            gói.
          </p>
        </div>
        {canEdit && (
          <button
            className="manager-button primary"
            disabled={action.busy}
            onClick={() => {
              action.reset();
              edit(null);
            }}
          >
            Thêm chỉ định
          </button>
        )}
      </header>
      <Feedback {...catalog} />
      {editor === undefined && <Feedback {...action} />}
      {catalog.data && !canEdit && (
        <p>Chỉ quản lý toàn hệ thống được sửa danh mục dùng chung.</p>
      )}
      <div className="manager-card ql-box ql-controls">
        <label className="manager-field">
          Tìm chỉ định
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Mã hoặc tên"
          />
        </label>
        <label className="manager-field">
          Trạng thái
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Tất cả</option>
            <option value="true">Đang áp dụng</option>
            <option value="false">Ngừng áp dụng</option>
          </select>
        </label>
        <p>
          {rows.length}/{catalog.data?.services.length ?? 0} chỉ định
        </p>
      </div>
      {catalog.data && (
        <div className="manager-card ql-table">
          <table className="mg-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tên chỉ định</th>
                <th>Kiểu kết quả</th>
                <th>Trạng thái</th>
                {canEdit && <th>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code}>
                  <td>{r.code}</td>
                  <td>{r.name}</td>
                  <td>{labels[r.resultType]}</td>
                  <td>
                    <StatusBadge
                      label={r.active ? "Đang áp dụng" : "Ngừng áp dụng"}
                      variant={r.active ? "positive" : "neutral"}
                    />
                  </td>
                  {canEdit && (
                    <td>
                      <button
                        className="manager-button secondary"
                        disabled={action.busy}
                        onClick={() => {
                          action.reset();
                          edit(r);
                        }}
                      >
                        Sửa
                      </button>{" "}
                      <button
                        className={`manager-button ${r.active ? "danger" : "secondary"}`}
                        disabled={action.busy}
                        onClick={() => {
                          action.reset();
                          setTarget(r);
                        }}
                      >
                        {r.active ? "Ngừng áp dụng" : "Áp dụng lại"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={canEdit ? 5 : 4}>Không có chỉ định phù hợp.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <div ref={panelRef} className="ops-panel">
        {editor !== undefined && canEdit && (
          <form
            key={editor?.code ?? "new"}
            className="manager-card ops-form"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const body = {
                code: String(data.get("code")),
                name: String(data.get("name")).trim(),
                resultType: data.get("resultType"),
              };
              void action.run(async () => {
                await http<Entry>(editor ? route(editor.code) : ROOT, {
                  method: editor ? "PUT" : "POST",
                  body: JSON.stringify(body),
                });
                edit(undefined);
                catalog.refresh();
              }, "Đã lưu chỉ định");
            }}
          >
            <h2>
              {editor ? `Sửa chỉ định ${editor.name}` : "Tạo chỉ định mới"}
            </h2>
            <Feedback {...action} />
            <label className="manager-field">
              Mã dịch vụ
              <input
                name="code"
                defaultValue={editor?.code ?? ""}
                pattern="[A-Za-z0-9_\-]{1,16}"
                maxLength={16}
                required
                readOnly={!!editor}
              />
            </label>
            <label className="manager-field">
              Tên chỉ định
              <input
                name="name"
                required
                maxLength={150}
                defaultValue={editor?.name ?? ""}
              />
            </label>
            <label className="manager-field">
              Kiểu kết quả
              <select
                name="resultType"
                defaultValue={editor?.resultType ?? "UNSPECIFIED"}
              >
                {Object.entries(labels).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <div className="ops-actions">
              <button className="manager-button primary" disabled={action.busy}>
                Lưu
              </button>
              <button
                type="button"
                className="manager-button secondary"
                disabled={action.busy}
                onClick={() => {
                  edit(undefined);
                  action.reset();
                }}
              >
                Hủy
              </button>
            </div>
          </form>
        )}
      </div>
      <dialog
        ref={confirmRef}
        className="indication-confirm"
        aria-labelledby="indication-confirm-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!action.busy) setTarget(null);
        }}
      >
        {target && (
          <>
            <h2 id="indication-confirm-title">
              {target.active
                ? "Xác nhận ngừng áp dụng"
                : "Xác nhận áp dụng lại"}
            </h2>
            <p>
              Chỉ định: <strong>{target.name}</strong> ({target.code})
            </p>
            <p className="indication-confirm-note">
              {target.active
                ? "Chỉ định sẽ không còn được chọn mới từ danh mục đang áp dụng. Các gói đã lưu vẫn giữ chỉ định."
                : "Chỉ định sẽ xuất hiện trở lại trong danh mục đang áp dụng."}
            </p>
            <Feedback {...action} />
            <div className="indication-confirm-actions">
              <button
                type="button"
                autoFocus
                className="manager-button secondary"
                disabled={action.busy}
                onClick={() => {
                  setTarget(null);
                  action.reset();
                }}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className={`manager-button ${target.active ? "danger" : "primary"}`}
                disabled={action.busy}
                onClick={() => {
                  void action.run(async () => {
                    await http<void>(route(target.code) + "/status", {
                      method: "PATCH",
                      body: JSON.stringify({ active: !target.active }),
                    });
                    setTarget(null);
                    edit(undefined);
                    catalog.refresh();
                  }, "Đã cập nhật trạng thái");
                }}
              >
                {action.busy
                  ? "Đang xử lý…"
                  : target.active
                    ? "Ngừng áp dụng"
                    : "Áp dụng lại"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
