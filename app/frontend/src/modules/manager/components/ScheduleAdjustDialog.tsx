import { useEffect, useMemo, useState } from 'react';
import type { AdjustLimitPayload, ScheduleOverview, TransferPayload } from '../../../types/scheduleCoordination';

interface Props {
  overview: ScheduleOverview;
  busy: boolean;
  error: string | null;
  onTransfer: (payload: TransferPayload) => void;
  onAdjust: (payload: AdjustLimitPayload) => void;
  onClose: () => void;
}

type Tab = 'transfer' | 'limit';

interface ShiftOption {
  id: string;
  label: string;
  stationCode: string;
  booked: number;
}

export default function ScheduleAdjustDialog({ overview, busy, error, onTransfer, onAdjust, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('transfer');
  const [localError, setLocalError] = useState<string | null>(null);

  // Chuyển luồng
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [count, setCount] = useState('');

  // Định mức
  const [doctorId, setDoctorId] = useState('');
  const [limit, setLimit] = useState('');

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const shiftOptions: ShiftOption[] = useMemo(
    () =>
      overview.doctors.flatMap((d) =>
        d.shifts.map((s) => ({
          id: s.shiftId,
          label: `${d.doctorName} · ${s.slotLabel} (${s.booked} lượt)`,
          stationCode: s.stationCode,
          booked: s.booked,
        })),
      ),
    [overview],
  );

  const selectedDoctor = overview.doctors.find((d) => d.doctorId === doctorId);

  function submitTransfer() {
    setLocalError(null);
    const from = shiftOptions.find((o) => o.id === fromId);
    const to = shiftOptions.find((o) => o.id === toId);
    const n = Number(count);
    if (!from || !to) return setLocalError('Vui lòng chọn ca nguồn và ca đích');
    if (from.id === to.id) return setLocalError('Ca nguồn và ca đích phải khác nhau');
    if (from.stationCode !== to.stationCode) return setLocalError('Chỉ chuyển luồng giữa các ca của cùng một trạm y tế');
    if (!/^\d+$/.test(count.trim()) || n < 1) return setLocalError('Số lượng cần chuyển phải là số nguyên từ 1 trở lên');
    if (n > from.booked) return setLocalError(`Ca nguồn chỉ có ${from.booked} lượt đã đăng ký`);
    onTransfer({ fromShiftId: from.id, toShiftId: to.id, count: n });
  }

  function submitLimit() {
    setLocalError(null);
    const n = Number(limit);
    if (!selectedDoctor) return setLocalError('Vui lòng chọn bác sĩ');
    if (!/^\d+$/.test(limit.trim()) || n < 1) return setLocalError('Định mức phải là số nguyên từ 1 trở lên');
    if (n > overview.maxPerDoctor) return setLocalError(`Định mức tối đa ${overview.maxPerDoctor} lượt/bác sĩ/ngày`);
    if (n < selectedDoctor.total) {
      return setLocalError(`Định mức không được nhỏ hơn số lượt đã đăng ký (${selectedDoctor.total})`);
    }
    onAdjust({ doctorId: selectedDoctor.doctorId, date: overview.date, limit: n });
  }

  const shownError = localError ?? error;

  return (
    <div className="mg-overlay" onMouseDown={(ev) => ev.target === ev.currentTarget && !busy && onClose()}>
      <div className="mg-dialog mg-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="mg-adjust-title">
        <h2 id="mg-adjust-title">Điều chỉnh lịch</h2>

        <div className="mg-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'transfer'}
            className={`mg-tab${tab === 'transfer' ? ' mg-tab-active' : ''}`}
            onClick={() => {
              setTab('transfer');
              setLocalError(null);
            }}
          >
            Chuyển luồng
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'limit'}
            className={`mg-tab${tab === 'limit' ? ' mg-tab-active' : ''}`}
            onClick={() => {
              setTab('limit');
              setLocalError(null);
            }}
          >
            Định mức
          </button>
        </div>

        {tab === 'transfer' ? (
          <div className="mg-stack">
            <p className="mg-label">
              Chuyển lịch hẹn (đăng ký muộn nhất trước) sang ca khác trong ngày, cùng trạm y tế.
            </p>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-from">
                Ca nguồn
              </label>
              <select id="mg-from" value={fromId} onChange={(ev) => setFromId(ev.target.value)}>
                <option value="">Chọn ca nguồn...</option>
                {shiftOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-to">
                Ca đích
              </label>
              <select id="mg-to" value={toId} onChange={(ev) => setToId(ev.target.value)}>
                <option value="">Chọn ca đích...</option>
                {shiftOptions
                  .filter((o) => o.id !== fromId)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
              </select>
            </div>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-count">
                Số lượng lịch hẹn cần chuyển
              </label>
              <input
                id="mg-count"
                type="text"
                inputMode="numeric"
                placeholder="Số lượng..."
                value={count}
                onChange={(ev) => setCount(ev.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
        ) : (
          <div className="mg-stack">
            <p className="mg-label">Đặt lại số lượt khám tối đa của một bác sĩ trong ngày (tối đa {overview.maxPerDoctor}).</p>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-doctor">
                Bác sĩ
              </label>
              <select id="mg-doctor" value={doctorId} onChange={(ev) => setDoctorId(ev.target.value)}>
                <option value="">Chọn bác sĩ...</option>
                {overview.doctors.map((d) => (
                  <option key={d.doctorId} value={d.doctorId}>
                    {d.doctorName} — đã đăng ký {d.total}/{d.limit}
                  </option>
                ))}
              </select>
            </div>
            <div className="mg-field">
              <label className="mg-label" htmlFor="mg-limit">
                Định mức mới (lượt/ngày)
              </label>
              <input
                id="mg-limit"
                type="text"
                inputMode="numeric"
                placeholder={`Tối đa ${overview.maxPerDoctor}...`}
                value={limit}
                onChange={(ev) => setLimit(ev.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
        )}

        {shownError && (
          <div className="mg-alert mg-alert-error" role="alert">
            {shownError}
          </div>
        )}

        <div className="mg-form-actions">
          <button type="button" className="mg-btn" onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button
            type="button"
            className="mg-btn mg-btn-dark"
            onClick={tab === 'transfer' ? submitTransfer : submitLimit}
            disabled={busy}
          >
            {busy ? 'Đang lưu…' : tab === 'transfer' ? 'Chuyển lịch' : 'Lưu định mức'}
          </button>
        </div>
      </div>
    </div>
  );
}
