import { useState } from 'react';
import type { ExamQuota } from '../../../types/examQuota';
import QuotaForm from '../components/QuotaForm';
import QuotaTable from '../components/QuotaTable';
import { useExamQuotas } from '../hooks/useExamQuotas';
import { useHealthStations } from '../hooks/useHealthStations';

/** UC19 – Thiết lập chỉ tiêu khám. */
export default function ExamQuotasPage() {
  const list = useExamQuotas();
  const { stations, loaded: stationsLoaded } = useHealthStations();
  const [editing, setEditing] = useState<ExamQuota | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="mg-page mg-page-wide">
      <header className="manager-page-heading">
        <div>
          <h1>Thiết lập chỉ tiêu khám</h1>
          <p>Phân bổ hạn ngạch khám miễn phí cho từng trạm y tế.</p>
        </div>
      </header>

      {notice && (
        <div className="mg-alert mg-alert-ok" role="status">
          {notice}
        </div>
      )}
      {list.error && (
        <div className="mg-alert mg-alert-error" role="alert">
          {list.error}{' '}
          <button type="button" className="mg-link" onClick={list.reload}>
            Thử lại
          </button>
        </div>
      )}

      <div className="mg-split">
        <section className="mg-card mg-list">
          <QuotaTable
            rows={list.data}
            loading={list.loading}
            selectedId={editing?.id ?? null}
            onEdit={(quota) => {
              setNotice(null);
              setEditing(quota);
            }}
          />
        </section>

        <QuotaForm
          key={editing?.id ?? 'new'}
          quota={editing}
          stations={stations}
          stationsLoaded={stationsLoaded}
          onCancel={() => setEditing(null)}
          onSaved={(saved, wasEdit) => {
            setNotice(
              wasEdit
                ? `Đã cập nhật chỉ tiêu của ${saved.stationName ?? saved.stationCode}.`
                : `Đã lưu chỉ tiêu cho ${saved.stationName ?? saved.stationCode}.`,
            );
            setEditing(null);
            list.reload();
          }}
        />
      </div>
    </div>
  );
}
