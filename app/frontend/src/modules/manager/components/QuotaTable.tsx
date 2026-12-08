import type { ExamQuota } from '../../../types/examQuota';
import { formatDate, formatNumber } from '../../../utils/quotaFormat';

interface Props {
  rows: ExamQuota[];
  loading: boolean;
  selectedId: string | null;
  onEdit: (quota: ExamQuota) => void;
}

export default function QuotaTable({ rows, loading, selectedId, onEdit }: Props) {
  return (
    <table className="mg-table" aria-busy={loading}>
      <thead>
        <tr>
          <th>Đợt khám</th>
          <th>Trạm y tế</th>
          <th>Hạn ngạch</th>
          <th>Đã dùng</th>
          <th>Từ ngày</th>
          <th>Đến ngày</th>
          <th aria-label="Thao tác" />
        </tr>
      </thead>
      <tbody>
        {rows.map((q) => (
          <tr key={q.id} className={q.id === selectedId ? 'mg-row-selected' : undefined}>
            <td>{q.period}</td>
            <td className="mg-strong">{q.stationName ?? q.stationCode}</td>
            <td>{formatNumber(q.limit)}</td>
            <td>{formatNumber(q.used)}</td>
            <td>{formatDate(q.startDate)}</td>
            <td>{formatDate(q.endDate)}</td>
            <td className="mg-right">
              <button type="button" className="mg-btn mg-btn-sm" onClick={() => onEdit(q)}>
                Sửa
              </button>
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={7} className="mg-empty">
              {loading ? 'Đang tải…' : 'Chưa có chỉ tiêu nào. Hãy phân bổ chỉ tiêu ở khung bên phải.'}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
