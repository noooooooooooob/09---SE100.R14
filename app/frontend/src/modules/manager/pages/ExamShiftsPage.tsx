import "./ManagerOperations.css";
import {
  AlertTriangle,
  CalendarDays,
  CalendarPlus,
  Check,
  Pencil,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { HealthStation } from "../../../types/doctorAccount";
import type { ExamShift } from "../../../types/examShift";
import ExamShiftDialog from "../components/ExamShiftDialog";
import { managerDateParam } from "../managerDate";
import { listHealthStations } from "../services/doctorAccountService";
import { listExamShifts } from "../services/examShiftService";

export default function ExamShiftsPage() {
  const [params, setParams] = useSearchParams();
  const date = managerDateParam(params.get("date"));
  const stationCode = params.get("stationCode") ?? "";
  const [reload, setReload] = useState(0);
  const [stationReload, setStationReload] = useState(0);
  const [stations, setStations] = useState<HealthStation[] | null>(null);
  const [stationError, setStationError] = useState("");
  const [result, setResult] = useState<{
    key: string;
    items: ExamShift[];
    error?: string;
  } | null>(null);
  const [dialog, setDialog] = useState<{ shift?: ExamShift } | null>(null);
  const [notice, setNotice] = useState("");
  const filterKey = JSON.stringify([date, stationCode, reload]);
  const current = result?.key === filterKey ? result : null;
  const items = current?.items ?? [];

  useEffect(() => {
    const request = new AbortController();
    void listHealthStations(request.signal)
      .then((data) => {
        if (!request.signal.aborted) setStations(data);
      })
      .catch((err: unknown) => {
        if (!request.signal.aborted) {
          setStationError(
            err instanceof Error ? err.message : "Không tải được trạm y tế.",
          );
        }
      });
    return () => request.abort();
  }, [stationReload]);

  useEffect(() => {
    const request = new AbortController();
    void listExamShifts(date, stationCode, request.signal)
      .then((data) => {
        if (!request.signal.aborted) setResult({ key: filterKey, items: data });
      })
      .catch((err: unknown) => {
        if (!request.signal.aborted) {
          setResult({
            key: filterKey,
            items: [],
            error:
              err instanceof Error ? err.message : "Không tải được ca khám.",
          });
        }
      });
    return () => request.abort();
  }, [date, stationCode, filterKey]);

  function changeFilters(nextDate: string, nextStation: string) {
    const query = new URLSearchParams({ date: nextDate });
    if (nextStation) query.set("stationCode", nextStation);
    setResult(null);
    setParams(query, { replace: true });
  }

  const [partial, setPartial] = useState(false);
  function saved(
    shift: ExamShift,
    _edited: boolean,
    message: string,
    hasErrors: boolean,
  ) {
    setDialog(null);
    setPartial(hasErrors);
    setNotice(message);
    changeFilters(shift.date, stationCode ? (shift.stationCode ?? "") : "");
    setReload((key) => key + 1);
  }

  return (
    <section className="manager-page ops-page">
      <header className="manager-page-heading">
        <div>
          <h1>Quản lý ca khám</h1>
          <p>Tạo khung giờ khám và phân công bác sĩ theo trạm y tế.</p>
        </div>
        <button
          type="button"
          className="manager-button primary"
          disabled={!stations?.length}
          onClick={() => {
            setNotice("");
            setDialog({});
          }}
        >
          <CalendarPlus size={17} aria-hidden="true" /> Tạo ca khám
        </button>
      </header>

      {notice && (
        <div
          className={partial ? "manager-alert error" : "manager-alert success"}
          role={partial ? "alert" : "status"}
        >
          <Check size={17} aria-hidden="true" />
          {notice}
        </div>
      )}
      {stationError && (
        <div className="manager-alert error" role="alert">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>{stationError}</span>
          <button
            type="button"
            className="mg-link"
            onClick={() => {
              setStationError("");
              setStationReload((key) => key + 1);
            }}
          >
            Thử lại
          </button>
        </div>
      )}
      {stations?.length === 0 && (
        <p className="manager-callout warning">
          Chưa có trạm y tế để phân công ca khám.
        </p>
      )}

      <div className="manager-toolbar-card exam-shift-filters">
        <label className="manager-field">
          Ngày khám
          <input
            type="date"
            value={date}
            onChange={(event) => {
              if (event.target.value && event.target.value !== date) {
                setNotice("");
                changeFilters(event.target.value, stationCode);
              }
            }}
          />
        </label>
        <label className="manager-field">
          Trạm y tế
          <select
            value={stationCode}
            disabled={!stations}
            onChange={(event) => {
              setNotice("");
              changeFilters(date, event.target.value);
            }}
          >
            <option value="">Tất cả trạm</option>
            {stations?.map((station) => (
              <option key={station.id} value={station.id}>
                {station.name}
              </option>
            ))}
          </select>
        </label>
        <Link
          to={`/manager/appointments?date=${date}&stationCode=${encodeURIComponent(stationCode)}`}
          className="manager-button secondary"
        >
          <CalendarDays size={16} aria-hidden="true" /> Điều phối lịch khám
        </Link>
      </div>

      <section className="manager-card manager-table-card">
        <header className="manager-card-heading">
          <div>
            <h2>Danh sách ca khám</h2>
            <p>Ca đã bắt đầu hoặc đã có phiếu đăng ký chỉ được xem.</p>
          </div>
          <button
            type="button"
            className="manager-button secondary"
            disabled={!current}
            onClick={() => setReload((key) => key + 1)}
          >
            <RefreshCw size={16} aria-hidden="true" /> Làm mới
          </button>
        </header>

        {!current ? (
          <p className="exam-shift-help" role="status">
            Đang tải ca khám…
          </p>
        ) : current.error ? (
          <div className="manager-alert error" role="alert">
            <AlertTriangle size={17} aria-hidden="true" />
            {current.error}
          </div>
        ) : items.length === 0 ? (
          <div className="manager-empty compact">
            <CalendarDays size={24} aria-hidden="true" />
            <h3>Chưa có ca khám theo bộ lọc</h3>
            <p>Chọn ngày hoặc trạm khác để xem các ca đã phân công.</p>
          </div>
        ) : (
          <div className="manager-table-wrap">
            <table
              className="manager-table exam-shift-table"
              role="table"
              aria-label="Ca khám"
            >
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">
                    Khung giờ
                  </th>
                  <th scope="col" role="columnheader">
                    Trạm y tế
                  </th>
                  <th scope="col" role="columnheader">
                    Bác sĩ
                  </th>
                  <th scope="col" role="columnheader">
                    Lượt đã đặt
                  </th>
                  <th scope="col" role="columnheader">
                    Trạng thái
                  </th>
                  <th scope="col" role="columnheader">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map((shift) => (
                  <tr role="row" key={shift.id}>
                    <td role="cell" className="exam-shift-slot">
                      <strong>
                        {shift.startTime?.slice(0, 5) ?? "—"} –{" "}
                        {shift.endTime?.slice(0, 5) ?? "—"}
                      </strong>
                    </td>
                    <td role="cell">
                      {shift.stationName ||
                        shift.stationCode ||
                        "Chưa gán trạm"}
                    </td>
                    <td role="cell">{shift.doctorName || "Chưa gán bác sĩ"}</td>
                    <td role="cell">
                      {shift.booked}
                      <span
                        className="exam-shift-mobile-caption"
                        aria-hidden="true"
                      >
                        {" "}
                        lượt đã đặt
                      </span>
                    </td>
                    <td role="cell">
                      <span
                        className={`manager-status ${shift.editBlockedReason ? "warning" : "positive"}`}
                      >
                        {shift.editBlockedReason
                          ? "Đã khóa · Chỉ xem"
                          : "Có thể sửa"}
                      </span>
                      {shift.editBlockedReason && (
                        <details className="ops-lock-reason">
                          <summary>Lý do khóa</summary>
                          <p>{shift.editBlockedReason}</p>
                        </details>
                      )}
                    </td>
                    <td role="cell" className="exam-shift-table-action">
                      {shift.editBlockedReason ? (
                        <span>—</span>
                      ) : (
                        <button
                          type="button"
                          className="manager-button secondary exam-shift-edit"
                          disabled={!stations?.length}
                          aria-label={`Sửa ca ${shift.startTime?.slice(0, 5) ?? ""} của ${shift.doctorName ?? "bác sĩ chưa được gán"}`}
                          onClick={() => {
                            setNotice("");
                            setDialog({ shift });
                          }}
                        >
                          <Pencil size={14} aria-hidden="true" /> Sửa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog && stations && (
        <ExamShiftDialog
          shift={dialog.shift}
          initialDate={date}
          initialStation={stationCode}
          stations={stations}
          onClose={() => setDialog(null)}
          onSaved={saved}
        />
      )}
    </section>
  );
}
