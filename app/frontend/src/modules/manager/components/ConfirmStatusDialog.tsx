import { useEffect } from 'react';
import type { DoctorAccount } from '../../../types/doctorAccount';

interface Props {
  account: DoctorAccount;
  action: 'lock' | 'unlock';
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmStatusDialog({ account, action, busy, error, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const locking = action === 'lock';
  return (
    <div className="mg-overlay" onMouseDown={(ev) => ev.target === ev.currentTarget && !busy && onCancel()}>
      <div className="mg-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-confirm-title">
        <h2 id="mg-confirm-title">{locking ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}</h2>
        <p>
          {locking
            ? `Bác sĩ ${account.fullName} sẽ không thể đăng nhập cho đến khi được mở khóa.`
            : `Bác sĩ ${account.fullName} sẽ có thể đăng nhập trở lại.`}
        </p>
        {error && (
          <div className="mg-alert mg-alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="mg-form-actions">
          <button type="button" className="mg-btn" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button type="button" className={`mg-btn ${locking ? 'mg-btn-danger' : 'mg-btn-dark'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xử lý…' : locking ? 'Khóa' : 'Mở khóa'}
          </button>
        </div>
      </div>
    </div>
  );
}
