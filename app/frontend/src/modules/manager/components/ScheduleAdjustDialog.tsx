import { useEffect, useRef, useState } from 'react';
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
  canReceive: boolean;
  booked: number;
  doctorId: string;
  remaining: number;
}

export default function ScheduleAdjustDialog({ overview, busy, error, onTransfer, onAdjust, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('transfer');
  const [localError, setLocalError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Chuyển luồng
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [count, setCount] = useState('');

  // Định mức
  const [doctorId, setDoctorId] = useState('');
  const [limit, setLimit] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const shiftOptions: ShiftOption[] = overview.doctors.flatMap((d) =>
    d.shifts.map((s) => ({
      id: s.shiftId,
      label: `${d.doctorName} · ${s.slotLabel} · ${s.stationCode} (${s.booked} lượt)`,
      stationCode: s.stationCode, canReceive: s.canReceive,
      booked: s.booked,
      doctorId: d.doctorId,
      remaining: Math.max(0, d.limit - d.total),
    })),
  );
  const from = shiftOptions.find((shift) => shift.id === fromId);
  const destinations = from ? shiftOptions.filter((shift) =>
    shift.canReceive && shift.id !== from.id && shift.stationCode === from.stationCode
      && (shift.doctorId === from.doctorId || shift.remaining > 0),
  ) : [];
  const to = destinations.find((shift) => shift.id === toId);

  const selectedDoctor = overview.doctors.find((d) => d.doctorId === doctorId);

  function submitTransfer() {
    setLocalError(null);
    const n = Number(count);
    if (!from || !to) return setLocalError('Vui lòng chọn ca nguồn và ca đích');
    if (!/^\d+$/.test(count.trim()) || n < 1) return setLocalError('Số lượng cần chuyển phải là số nguyên từ 1 trở lên');
    if (n > from.booked) return setLocalError(`Ca nguồn chỉ có ${from.booked} lượt đã đăng ký`);
    if (from.doctorId !== to.doctorId && n > to.remaining) {
      return setLocalError(`Bác sĩ nhận còn ${to.remaining} lượt theo định mức ngày`);
    }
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
    <dialog ref={dialogRef} className="mg-dialog mg-dialog-wide schedule-dialog" aria-labelledby="mg-adjust-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
        <h2 id="mg-adjust-title">Điều chỉnh lịch</h2>

        <div className="mg-tabs" role="group" aria-label="Thao tác điều phối">
          <button
            type="button"
            aria-pressed={tab === 'transfer'}
            disabled={busy}
            className={`mg-tab${tab === 'transfer' ? ' mg-tab-active' : ''}`}
            onClick={() => {
              setTab('transfer');
              setLocalError(null);
            }}
          >
            Chuyển lịch
          </button>
          <button
            type="button"
            aria-pressed={tab === 'limit'}
            disabled={busy}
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
              <select id="mg-from" value={fromId} disabled={busy} onChange={(ev) => {
                setFromId(ev.target.value);
                setToId('');
                setLocalError(null);
              }}>
                <option value="">Chọn ca nguồn...</option>
                {shiftOptions.filter((option) => option.booked > 0).map((o) => (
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
              <select id="mg-to" value={toId} disabled={busy || !destinations.length} onChange={(ev) => setToId(ev.target.value)}>
                <option value="">Chọn ca đích...</option>
                {destinations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
              </select>
              {from && destinations.length === 0 && <span className="mg-label">Không có ca nhận phù hợp trong trạm.</span>}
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
                disabled={busy}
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
              <select id="mg-doctor" value={doctorId} disabled={busy} onChange={(ev) => setDoctorId(ev.target.value)}>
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
                disabled={busy}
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
            disabled={busy || (tab === 'transfer' && !to)}
          >
            {busy ? 'Đang lưu…' : tab === 'transfer' ? 'Chuyển lịch' : 'Lưu định mức'}
          </button>
        </div>
    </dialog>
  );
}
