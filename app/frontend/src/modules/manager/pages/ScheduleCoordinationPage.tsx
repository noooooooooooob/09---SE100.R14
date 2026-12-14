import { useState } from 'react';
import type { ScheduleOverview } from '../../../types/scheduleCoordination';
import ScheduleAdjustDialog from '../components/ScheduleAdjustDialog';
import ScheduleTable from '../components/ScheduleTable';
import { useScheduleCoordination } from '../hooks/useScheduleCoordination';
import { adjustDailyLimit, transferAppointments } from '../services/scheduleCoordinationService';

/** Ngày hôm nay theo giờ máy, dạng yyyy-MM-dd (không dùng toISOString vì bị lệch múi giờ). */
function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** UC20 – Điều phối lịch khám. */
export default function ScheduleCoordinationPage() {
  const [date, setDate] = useState(todayIso);
  const list = useScheduleCoordination(date);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const summary = list.data?.summary;

  async function run(action: () => Promise<ScheduleOverview>, message: string) {
    setBusy(true);
    setDialogError(null);
    try {
      const result = await action();
      list.setData(result);
      setNotice(message);
      setDialogOpen(false);
    } catch (err) {
      setDialogError(err instanceof Error ? err.message : 'Thao tác thất bại');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mg-page mg-page-wide">
      <h1 className="mg-title">Điều phối lịch khám</h1>
      <p className="mg-subtitle">
        Theo dõi tải theo bác sĩ. Mỗi bác sĩ tối đa {list.data?.maxPerDoctor ?? 50} lượt/ngày.
      </p>

      <div className="mg-toolbar">
        <input
          type="date"
          className="mg-date"
          aria-label="Ngày khám"
          value={date}
          onChange={(ev) => {
            setNotice(null);
            if (ev.target.value) setDate(ev.target.value);
          }}
        />
        <button
          type="button"
          className="mg-btn mg-btn-dark"
          disabled={!list.data || list.data.doctors.length === 0}
          onClick={() => {
            setNotice(null);
            setDialogError(null);
            setDialogOpen(true);
          }}
        >
          Điều chỉnh lịch
        </button>
      </div>

      <div className="mg-stats">
        <div className="mg-stat">
          <div className="mg-stat-num">{summary?.doctorsOnDuty ?? '–'}</div>
          <div className="mg-stat-label">Bác sĩ đang trực</div>
        </div>
        <div className="mg-stat">
          <div className="mg-stat-num">{summary?.booked ?? '–'}</div>
          <div className="mg-stat-label">Lượt đã đăng ký</div>
        </div>
        <div className="mg-stat">
          <div className="mg-stat-num">{summary?.available ?? '–'}</div>
          <div className="mg-stat-label">Lượt còn trống</div>
        </div>
        <div className="mg-stat">
          <div className="mg-stat-num">{summary?.fullDoctors ?? '–'}</div>
          <div className="mg-stat-label">Bác sĩ đã đầy</div>
        </div>
      </div>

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

      <section className="mg-card mg-list">
        <ScheduleTable overview={list.data} loading={list.loading} />
      </section>

      {dialogOpen && list.data && (
        <ScheduleAdjustDialog
          overview={list.data}
          busy={busy}
          error={dialogError}
          onClose={() => setDialogOpen(false)}
          onTransfer={(payload) => run(() => transferAppointments(payload), 'Đã chuyển lịch hẹn.')}
          onAdjust={(payload) => run(() => adjustDailyLimit(payload), 'Đã cập nhật định mức khám.')}
        />
      )}
    </div>
  );
}
