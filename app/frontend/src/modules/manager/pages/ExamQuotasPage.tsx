import { useEffect, useRef, useState } from "react";
import type { ExamQuota } from "../../../types/examQuota";
import QuotaForm from "../components/QuotaForm";
import QuotaTable from "../components/QuotaTable";
import { useExamQuotas } from "../hooks/useExamQuotas";
import { useHealthStations } from "../hooks/useHealthStations";

import { quotaUsage, formatNumber } from "../../../utils/quotaFormat";
import "./ManagerOperations.css";

/** UC19 – Thiết lập chỉ tiêu khám. */
export default function ExamQuotasPage() {
  const [filter, setFilter] = useState("");
  const [period, setPeriod] = useState("");
  const [station, setStation] = useState("");
  const list = useExamQuotas();
  const ready = !list.loading && !list.error;
  const supportsArea =
    ready &&
    list.data.every((q) => q.area !== undefined || q.actual !== undefined);
  const {
    stations,
    loaded: stationsLoaded,
    error: stationError,
    reload: reloadStations,
  } = useHealthStations();
  const [editing, setEditing] = useState<ExamQuota | null | undefined>(
    undefined,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editing !== undefined)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editing]);
  const rows = list.data.filter(
    (q) =>
      (!period || q.period === period) &&
      (!station || q.stationCode === station) &&
      [q.area, q.stationName, q.stationCode]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const usage = rows.map(quotaUsage);
  const known = ready && usage.every((u) => u.used !== null);
  const totals = [
    ready ? rows.reduce((n, q) => n + q.limit, 0) : null,
    known ? usage.reduce((n, u) => n + (u.used ?? 0), 0) : null,
    known ? usage.reduce((n, u) => n + (u.remaining ?? 0), 0) : null,
  ];
  return (
    <div className="mg-page mg-page-wide ops-page">
      <header className="manager-page-heading">
        <div>
          <h1>Thiết lập chỉ tiêu khám</h1>
          <p>Phân bổ hạn ngạch khám miễn phí cho từng trạm y tế.</p>
        </div>
        <button
          type="button"
          className="manager-button primary"
          disabled={!ready || !stationsLoaded}
          onClick={() => {
            setNotice(null);
            setEditing(null);
          }}
        >
          Tạo chỉ tiêu mới
        </button>
      </header>

      {notice && (
        <div className="mg-alert mg-alert-ok" role="status">
          {notice}
        </div>
      )}
      {stationError && (
        <div role="alert" className="mg-alert mg-alert-error">
          {stationError} <button onClick={reloadStations}>Thử lại</button>
        </div>
      )}
      {list.error && (
        <div className="mg-alert mg-alert-error" role="alert">
          {list.error}{" "}
          <button type="button" className="mg-link" onClick={list.reload}>
            Thử lại
          </button>
        </div>
      )}

      <div className="ops-stack">
        <section className="mg-card mg-list">
          <div className="ops-filters">
            <label className="manager-field">
              Kỳ khám
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="">Tất cả kỳ</option>
                {[...new Set(list.data.map((q) => q.period))].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label className="manager-field">
              Trạm y tế
              <select
                value={station}
                onChange={(e) => setStation(e.target.value)}
              >
                <option value="">Tất cả trạm</option>
                {[
                  ...new Map(
                    list.data.map((q) => [
                      q.stationCode,
                      q.stationName ?? q.stationCode,
                    ]),
                  ).entries(),
                ].map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="manager-field">
              Tìm theo trạm hoặc thôn, tổ
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
          </div>
          <p>
            Đang xem: {period || "Tất cả kỳ"} · {rows.length} chỉ tiêu
          </p>
          <div className="ops-kpis">
            {["Tổng chỉ tiêu", "Đã dùng", "Còn lại"].map((label, i) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{formatNumber(totals[i])}</strong>
              </div>
            ))}
          </div>
          {ready && usage.some((u) => !u.verified) && (
            <p>
              Chỉ tiêu chưa có số thực tế sử dụng bộ đếm nếu có; dấu — nghĩa là
              thiếu dữ liệu.
            </p>
          )}
          {!list.error && (
            <div className="ops-table-wrap">
              <QuotaTable
                rows={rows}
                loading={list.loading}
                selectedId={editing?.id ?? null}
                onEdit={(quota) => {
                  setNotice(null);
                  setEditing(quota);
                }}
              />
            </div>
          )}
        </section>

        <div ref={panelRef} className="ops-panel">
          {ready && editing !== undefined && (
            <QuotaForm
              key={editing?.id ?? "new"}
              quota={editing}
              stations={stations}
              stationsLoaded={stationsLoaded}
              supportsArea={supportsArea}
              onCancel={() => setEditing(undefined)}
              onSaved={(saved, wasEdit) => {
                setNotice(
                  wasEdit
                    ? `Đã cập nhật chỉ tiêu của ${saved.stationName ?? saved.stationCode}.`
                    : `Đã lưu chỉ tiêu cho ${saved.stationName ?? saved.stationCode}.`,
                );
                setEditing(undefined);
                list.reload();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
