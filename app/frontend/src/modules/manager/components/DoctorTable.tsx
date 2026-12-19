import type { DoctorAccount } from '../../../types/doctorAccount';

interface Props {
  rows: DoctorAccount[];
  loading: boolean;
  onMove: (account: DoctorAccount) => void;
  onToggle: (account: DoctorAccount) => void;
}

export default function DoctorTable({ rows, loading, onMove, onToggle }: Props) {
  return (
    <table className="mg-table" aria-busy={loading}>
      <thead>
        <tr>
          <th>Mã</th>
          <th>Họ tên</th>
          <th>Số điện thoại</th>
          <th>Số chứng chỉ</th>
          <th>Trạm y tế</th>
          <th>Trạng thái</th>
          <th aria-label="Thao tác" />
        </tr>
      </thead>
      <tbody>
        {rows.map((a) => {
          const active = a.status === 'HOAT_DONG';
          return (
            <tr key={a.id}>
              <td>{a.maBacSi ?? '—'}</td>
              <td className="mg-strong">{a.fullName}</td>
              <td>{a.phoneNumber ?? '—'}</td>
              <td>{a.soChungChi ?? '—'}</td>
              <td>{a.tenTram ?? '—'}</td>
              <td>{active ? 'Hoạt động' : 'Đã khóa'}</td>
              <td className="mg-right">
                <button type="button" className="mg-btn mg-btn-sm" onClick={() => onMove(a)}>Đổi trạm</button>{' '}
                <button type="button" className="mg-btn-lock" onClick={() => onToggle(a)}>
                  {active ? 'Khóa' : 'Mở khóa'}
                </button>
              </td>
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr>
            <td colSpan={7} className="mg-empty">
              {loading ? 'Đang tải…' : 'Không có tài khoản bác sĩ phù hợp.'}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
