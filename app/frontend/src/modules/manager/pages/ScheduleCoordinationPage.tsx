import { useHealthStations } from '../hooks/useHealthStations';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ScheduleOverview } from '../../../types/scheduleCoordination';
import ScheduleAdjustDialog from '../components/ScheduleAdjustDialog';
import ScheduleTable from '../components/ScheduleTable';
import { useScheduleCoordination } from '../hooks/useScheduleCoordination';
import { managerDateParam, todayInVietnam } from '../managerDate';
import { adjustDailyLimit, transferAppointments } from '../services/scheduleCoordinationService';

/** UC20 – Điều phối lịch khám. */
export default function ScheduleCoordinationPage() {
  const [params, setParams] = useSearchParams();
  const date = managerDateParam(params.get('date'));
  const list = useScheduleCoordination(date);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stationCode = params.get('stationCode') ?? '';
  const {stations,error: stationError} = useHealthStations();
  const doctors = list.data?.doctors.filter(d => !stationCode || d.shifts.some(s=>s.stationCode===stationCode)) ?? [];
  const summary = list.data && {
    doctorsOnDuty: doctors.length, booked: doctors.reduce((a,d)=>a+d.total,0),
    available: doctors.reduce((a,d)=>a+(d.shifts.some(s=>s.canReceive) ? Math.max(0,d.limit-d.total) : 0),0),
    fullDoctors: doctors.filter(d=>d.full).length
  };
  const data = list.data && summary ? {...list.data,doctors,summary,
    slots:list.data.slots.filter(slot=>doctors.some(d=>d.shifts.some(s=>s.slotKey===slot.key)))} : null;
  const isPast = date < todayInVietnam();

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
    <section className="manager-page mg-page">
      <header className="manager-page-heading">
        <div>
          <h1>Điều phối lịch khám</h1>
          <p>Theo dõi công suất theo bác sĩ, ca khám và trạm y tế trong ngày.</p>
        </div>
        <Link className="manager-button secondary" to={`/manager/exam-shifts?date=${date}&stationCode=${encodeURIComponent(stationCode)}`}>Quản lý ca khám</Link>
      </header>

      <div className="manager-toolbar-card schedule-toolbar">
        <label className="manager-field">
          Ngày khám
          <input
            type="date"
            value={date}
            disabled={busy}
            onChange={(ev) => {
              if (!ev.target.value || ev.target.value === date) return;
              setNotice(null);
              list.reload();
              setParams({ date: ev.target.value, stationCode }, { replace: true });
            }}
          />
        </label>
        <label className="manager-field">Trạm y tế
          <select value={stationCode} onChange={e=>setParams({date,stationCode:e.target.value})}>
            <option value="">Tất cả trạm</option>
            {stations.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {stationError && <span role="alert">{stationError}</span>}
        <button
          type="button"
          className="manager-button primary"
          disabled={isPast || list.loading || !data?.doctors.length}
          onClick={() => {
            setNotice(null);
            setDialogError(null);
            setDialogOpen(true);
          }}
        >
          Điều chỉnh lịch
        </button>
      </div>

      {isPast && <p className="manager-callout warning">Lịch của ngày đã qua chỉ được xem.</p>}

      <div className="manager-stat-grid schedule-stats">
        <div className="manager-stat-card"><span>Bác sĩ có ca</span><strong>{summary?.doctorsOnDuty ?? '–'}</strong></div>
        <div className="manager-stat-card"><span>Lượt đã đăng ký</span><strong>{summary?.booked ?? '–'}</strong></div>
        <div className="manager-stat-card"><span>Lượt còn theo định mức ngày</span><strong>{summary?.available ?? '–'}</strong></div>
        <div className="manager-stat-card"><span>Bác sĩ đạt định mức</span><strong>{summary?.fullDoctors ?? '–'}</strong></div>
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

      <section className="manager-card schedule-table-card">
        <div className="manager-card-heading">
          <div>
            <h2>Ca khám theo bác sĩ</h2>
            <p>Số lượt đã đăng ký theo ca. Định mức tối đa {data?.maxPerDoctor ?? 50} lượt mỗi bác sĩ trong ngày.</p>
          </div>
        </div>
        {list.error ? (
          <p>Không thể hiển thị dữ liệu ca khám.</p>
        ) : (
          <div className="manager-table-wrap">
            <ScheduleTable overview={data} loading={list.loading} />
          </div>
        )}
      </section>

      {dialogOpen && data && (
        <ScheduleAdjustDialog
          overview={data}
          busy={busy}
          error={dialogError}
          onClose={() => setDialogOpen(false)}
          onTransfer={(payload) => run(() => transferAppointments(payload), 'Đã chuyển lịch hẹn.')}
          onAdjust={(payload) => run(() => adjustDailyLimit(payload), 'Đã cập nhật định mức khám.')}
        />
      )}
    </section>
  );
}
