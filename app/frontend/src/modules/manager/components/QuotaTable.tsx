import type { ExamQuota } from "../../../types/examQuota";
import {
  formatDate,
  formatNumber,
  quotaUsage,
} from "../../../utils/quotaFormat";

interface Props {
  rows: ExamQuota[];
  loading: boolean;
  selectedId: string | null;
  onEdit: (quota: ExamQuota) => void;
}

export default function QuotaTable({
  rows,
  loading,
  selectedId,
  onEdit,
}: Props) {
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
        {rows.map((q) => {
          const usage = quotaUsage(q);
          return (
            <tr
              key={q.id}
              className={q.id === selectedId ? "mg-row-selected" : undefined}
            >
              <td>
                {q.period}
                {q.area !== undefined && (
                  <>
                    <br />
                    <small>{q.area || "Toàn trạm"}</small>
                  </>
                )}
              </td>
              <td className="mg-strong">{q.stationName ?? q.stationCode}</td>
              <td>{formatNumber(q.limit)}</td>
              <td>
                {formatNumber(usage.used)}
                <br />
                <small>Còn {formatNumber(usage.remaining)}</small>
                {usage.mismatch && (
                  <div className="mg-error">
                    Bộ đếm cũ {formatNumber(q.used)} · lưu để đồng bộ
                  </div>
                )}
                {!usage.verified && (
                  <div>
                    <small>
                      {usage.used === null ? "Chưa có dữ liệu" : "Theo bộ đếm"}
                    </small>
                  </div>
                )}
              </td>
              <td>{formatDate(q.startDate)}</td>
              <td>{formatDate(q.endDate)}</td>
              <td className="mg-right">
                <button
                  type="button"
                  className="mg-btn mg-btn-sm"
                  disabled={usage.used === null}
                  onClick={() => onEdit(q)}
                >
                  Sửa
                </button>
              </td>
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr>
            <td colSpan={7} className="mg-empty">
              {loading
                ? "Đang tải…"
                : "Chưa có chỉ tiêu nào. Hãy chọn Tạo chỉ tiêu mới để phân bổ."}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
