import { useEffect, useRef, useState } from 'react';
import type { ExamQuota } from '../../../types/examQuota';
import QuotaForm from '../components/QuotaForm';
import QuotaTable from '../components/QuotaTable';
import { useExamQuotas } from '../hooks/useExamQuotas';
import { useHealthStations } from '../hooks/useHealthStations';

/** UC19 – Thiết lập chỉ tiêu khám. */
export default function ExamQuotasPage() {
  const [filter,setFilter] = useState("");
  const list = useExamQuotas();
  const ready = !list.loading && !list.error;
  const supportsArea = ready && list.data.every(q => q.area !== undefined || q.actual !== undefined);
  const { stations, loaded: stationsLoaded, error: stationError, reload: reloadStations } = useHealthStations();
  const [editing, setEditing] = useState<ExamQuota | null | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (editing !== undefined) panelRef.current?.scrollIntoView({behavior:"smooth",block:"start"}); }, [editing !== undefined]);
  return (
    <div className="mg-page mg-page-wide">
      <header className="manager-page-heading">
        <div>
          <h1>Thiết lập chỉ tiêu khám</h1>
          <p>Phân bổ hạn ngạch khám miễn phí cho từng trạm y tế.</p>
        </div>
        <button type="button" className="mg-btn mg-btn-dark" disabled={!ready || !stationsLoaded} onClick={()=>{setNotice(null);setEditing(null);}}>Tạo chỉ tiêu mới</button>
      </header>

      {notice && (
        <div className="mg-alert mg-alert-ok" role="status">
          {notice}
        </div>
      )}
      {stationError && <div role="alert" className="mg-alert mg-alert-error">{stationError} <button onClick={reloadStations}>Thử lại</button></div>}
      {list.error && (
        <div className="mg-alert mg-alert-error" role="alert">
          {list.error}{' '}
          <button type="button" className="mg-link" onClick={list.reload}>
            Thử lại
          </button>
        </div>
      )}

      <div className="manager-inline-stack">
        <section className="mg-card mg-list">
          <label className="mg-field">
            {supportsArea ? 'Tìm theo kỳ, trạm hoặc thôn, tổ' : 'Tìm theo kỳ hoặc trạm'}
            <input value={filter} onChange={e => setFilter(e.target.value)} />
          </label>
          {!list.error && <QuotaTable
            rows={list.data.filter(q=>[q.period,q.stationName,q.area,q.stationCode].join(" ").toLowerCase().includes(filter.trim().toLowerCase()))}
            loading={list.loading}
            selectedId={editing?.id ?? null}
            onEdit={(quota) => {
              setNotice(null);
              setEditing(quota);
            }}
          />}
        </section>

        <div ref={panelRef} className="manager-inline-panel">{ready && editing !== undefined && (
          <QuotaForm
            key={editing?.id ?? 'new'}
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
        )}</div>
      </div>
    </div>
  );
}
