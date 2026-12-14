import { useEffect } from 'react';
import type { ScreeningPackage } from '../../../types/screeningPackage';

interface Props {
  pkg: ScreeningPackage;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function PackageStatusDialog({ pkg, busy, error, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const deactivating = pkg.active;
  return (
    <div className="mg-overlay" onMouseDown={(ev) => ev.target === ev.currentTarget && !busy && onCancel()}>
      <div className="mg-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-pkg-confirm-title">
        <h2 id="mg-pkg-confirm-title">{deactivating ? 'Ngừng áp dụng gói khám?' : 'Áp dụng lại gói khám?'}</h2>
        <p>
          {deactivating
            ? `Gói ${pkg.code} – ${pkg.name} sẽ không còn hiển thị cho người dân đăng ký mới. Các lịch đã đặt trước đó không bị ảnh hưởng.`
            : `Gói ${pkg.code} – ${pkg.name} sẽ hiển thị trở lại cho người dân phù hợp đăng ký.`}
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
          <button type="button" className={`mg-btn ${deactivating ? 'mg-btn-danger' : 'mg-btn-dark'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xử lý…' : deactivating ? 'Ngừng áp dụng' : 'Áp dụng lại'}
          </button>
        </div>
      </div>
    </div>
  );
}
