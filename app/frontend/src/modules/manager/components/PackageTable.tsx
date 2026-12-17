import type { ScreeningPackage } from '../../../types/screeningPackage';
import { formatAge, formatCycle, formatGender, formatMoney } from '../../../utils/packageFormat';

interface Props {
  rows: ScreeningPackage[];
  loading: boolean;
  onEdit: (pkg: ScreeningPackage) => void;
}

export default function PackageTable({ rows, loading, onEdit }: Props) {
  return (
    <table className="mg-table" aria-busy={loading}>
      <thead>
        <tr>
          <th>Mã</th>
          <th>Tên gói</th>
          <th>Độ tuổi</th>
          <th>Giới tính</th>
          <th>Nhóm đối tượng</th>
          <th>Chu kỳ</th>
          <th>Định mức</th>
          <th>Trạng thái</th>
          <th aria-label="Thao tác" />
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr key={p.code} className={p.active ? undefined : 'mg-muted'}>
            <td>{p.code}</td>
            <td className="mg-strong">{p.name}</td>
            <td>{formatAge(p.ageRange)}</td>
            <td>{formatGender(p.gender)}</td>
            <td className="mg-package-groups">{p.targetGroups?.length ? p.targetGroups.join(' · ') : 'Tất cả'}</td>
            <td>{formatCycle(p.cycleMonths)}</td>
            <td>{formatMoney(p.coverageLimit)}</td>
            <td>{p.active ? 'Áp dụng' : 'Ngừng'}</td>
            <td className="mg-right">
              <button type="button" className="mg-btn mg-btn-sm" onClick={() => onEdit(p)}>
                Sửa
              </button>
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={9} className="mg-empty">
              {loading ? 'Đang tải…' : 'Không có gói khám phù hợp.'}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
