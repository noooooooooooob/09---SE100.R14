import { useState, useEffect } from 'react';
import type { DoctorAccount } from '../../../types/doctorAccount';

interface Props {
  account: DoctorAccount;
  action: 'lock' | 'unlock' | 'station';
  stations: { id: string; name: string }[];
  busy: boolean;
  error: string | null;
  onConfirm: (reason: string, station: string) => void;
  onCancel: () => void;
}

export default function ConfirmStatusDialog({ stations, account, action, busy, error, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const [reason, setReason] = useState("");
  const [station, setStation] = useState("");
  const moving = action === "station";
  const locking = action === 'lock';
  return (
    <div className="mg-overlay" onMouseDown={(ev) => ev.target === ev.currentTarget && !busy && onCancel()}>
      <div className="mg-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-confirm-title">
        <h2 id="mg-confirm-title">{moving ? 'Đổi trạm công tác' : locking ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}</h2>
        <p>
          {moving ? account.fullName : locking
            ? `Bác sĩ ${account.fullName} sẽ không thể đăng nhập cho đến khi được mở khóa.`
            : `Bác sĩ ${account.fullName} sẽ có thể đăng nhập trở lại.`}
        </p>
        {locking && <p>Hãy điều phối các ca chưa kết thúc trước khi khóa tài khoản.</p>}
        {moving && <label className="mg-field">Trạm mới<select value={station} onChange={e => setStation(e.target.value)}>
          <option value="">Chọn trạm</option>{stations.filter(s => s.id !== account.maTram).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>}
        <label className="mg-field">Lý do<input maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label>
        {error && (
          <div className="mg-alert mg-alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="mg-form-actions">
          <button type="button" className="mg-btn" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button type="button" className={`mg-btn ${locking ? 'mg-btn-danger' : 'mg-btn-dark'}`} onClick={() => onConfirm(reason, station)} disabled={busy || !reason.trim() || (moving && !station)}>
            {busy ? 'Đang xử lý…' : moving ? 'Đổi trạm' : locking ? 'Khóa' : 'Mở khóa'}
          </button>
        </div>
      </div>
    </div>
  );
}
