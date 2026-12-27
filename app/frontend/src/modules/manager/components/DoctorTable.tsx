import type { DoctorAccount } from "../../../types/doctorAccount";
import StatusBadge from "./StatusBadge";
interface Props {
  rows: DoctorAccount[];
  loading: boolean;
  onEdit: (account: DoctorAccount) => void;
  onToggle: (account: DoctorAccount) => void;
}

export default function DoctorTable({
  rows,
  loading,
  onEdit,
  onToggle,
}: Props) {
  return (
    <table className="mg-table mg-doctor-list" aria-busy={loading}>
      <thead>
        <tr>
          <th>Mã</th>
          <th>Họ tên</th>
          <th>Tên đăng nhập</th>
          <th>Chuyên khoa</th>
          <th>Số điện thoại</th>
          <th>Số chứng chỉ</th>
          <th>Trạm y tế</th>
          <th>Trạng thái</th>
          <th>Thao tác</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((a) => {
          const active = a.status === "HOAT_DONG";
          return (
            <tr key={a.id}>
              <td>{a.maBacSi ?? "—"}</td>
              <td className="mg-strong">{a.fullName}</td>
              <td>{a.identifier}</td>
              <td>{a.chuyenKhoa ?? "—"}</td>
              <td>{a.phoneNumber ?? "—"}</td>
              <td>{a.soChungChi ?? "—"}</td>
              <td>{a.tenTram ?? "Chưa gán trạm"}</td>
              <td>
                <StatusBadge
                  label={active ? "Hoạt động" : "Đã khóa"}
                  variant={active ? "positive" : "negative"}
                />
              </td>
              <td className="mg-right">
                <button
                  type="button"
                  className="manager-button secondary mg-btn-sm"
                  onClick={() => onEdit(a)}
                >
                  Sửa
                </button>{" "}
                <button
                  type="button"
                  className={`manager-button mg-btn-sm ${
                    active ? "danger" : "primary"
                  }`}
                  onClick={() => onToggle(a)}
                >
                  {active ? "Khóa" : "Mở khóa"}
                </button>
              </td>
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr>
            <td colSpan={9} className="mg-empty">
              {loading ? "Đang tải…" : "Không có tài khoản bác sĩ phù hợp."}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
