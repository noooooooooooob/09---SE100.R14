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
          <th scope="col">Bác sĩ</th>
          {slots.map((s) => (
            <th scope="col" key={s.key}>{s.label}</th>
          ))}
          <th scope="col">Tổng lượt / định mức ngày</th>
        </tr>
      </thead>
      <tbody>
        {doctors.map((d) => (
          <tr key={d.doctorId}>
            <td>
              <strong>{d.doctorName}</strong>
              {d.stationName && new Set(d.shifts.map((shift) => shift.stationCode)).size === 1 &&
                <div className="mg-label">{d.stationName}</div>}
            </td>
            {slots.map((s) => {
              const shifts = d.shifts.filter((x) => x.slotKey === s.key);
              const showStation = d.shifts.some((shift) => shift.stationCode !== d.shifts[0]?.stationCode);
              return (
                <td key={s.key}>
                  {shifts.length ? shifts.map((shift) => (
                    <div className="schedule-slot-count" key={shift.shiftId}>
                      <strong>{shift.booked}</strong>{showStation && <span> · {shift.stationCode}</span>}
                    </div>
                  )) : <span aria-label="Không có ca">—</span>}
                </td>
              );
            })}
            <td>
              <div className="schedule-capacity-cell">
                <strong>{d.total} / {d.limit}</strong>
                <progress aria-label={`Công suất của ${d.doctorName}`} value={Math.min(d.total, d.limit)} max={d.limit} />
                {!d.shifts.some(s=>s.canReceive) ? <span className="mg-label">Không còn ca nhận lịch</span> : d.full ? (
                  <span className="manager-status warning">Đạt định mức</span>
                ) : (
                  <span className="mg-label">Còn {d.limit - d.total} lượt trong ngày</span>
                )}
              </div>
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
