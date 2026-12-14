import type { ScheduleOverview } from '../../../types/scheduleCoordination';

interface Props {
  overview: ScheduleOverview | null;
  loading: boolean;
}

/** Mỗi ô khung giờ là số lượt đã đăng ký trong ca đó; cột cuối là tổng/định mức của bác sĩ trong ngày. */
export default function ScheduleTable({ overview, loading }: Props) {
  const slots = overview?.slots ?? [];
  const doctors = overview?.doctors ?? [];

  return (
    <table className="mg-table" aria-busy={loading}>
      <thead>
        <tr>
          <th>Bác sĩ</th>
          {slots.map((s) => (
            <th key={s.key}>{s.label}</th>
          ))}
          <th>Tổng trong ngày</th>
        </tr>
      </thead>
      <tbody>
        {doctors.map((d) => (
          <tr key={d.doctorId}>
            <td>
              <div className="mg-strong">{d.doctorName}</div>
              {d.stationName && <div className="mg-label">{d.stationName}</div>}
            </td>
            {slots.map((s) => {
              const shift = d.shifts.find((x) => x.slotKey === s.key);
              return <td key={s.key}>{shift ? shift.booked : '—'}</td>;
            })}
            <td>
              {d.total}/{d.limit}
              {d.full && <span className="mg-full">Đầy</span>}
            </td>
          </tr>
        ))}
        {doctors.length === 0 && (
          <tr>
            <td colSpan={slots.length + 2} className="mg-empty">
              {loading ? 'Đang tải…' : 'Không có lịch khám nào trong ngày này.'}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
