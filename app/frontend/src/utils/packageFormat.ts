import type { PackageGender, ScreeningPackage } from '../types/screeningPackage';

/** "18-59" -> "18–59", ">= 60" -> "≥ 60", null -> "Tất cả". */
export function formatAge(ageRange: string | null): string {
  if (!ageRange || !ageRange.trim()) return 'Tất cả';
  return ageRange
    .replace(/(\d)\s*-\s*(\d)/, '$1–$2')
    .replace('>=', '≥')
    .replace('<=', '≤');
}

export function formatGender(gender: PackageGender): string {
  return gender === 'NAM' ? 'Nam' : gender === 'NU' ? 'Nữ' : gender === 'KHAC' ? 'Khác' : gender === 'NAM_NU' ? 'Nam/Nữ' : gender === 'ALL' ? 'Tất cả' : 'Cần kiểm tra';
}

export function formatCycle(months: ScreeningPackage['cycleMonths']): string {
  return months == null ? '—' : `${months} tháng`;
}

export function formatMoney(value: ScreeningPackage['coverageLimit']): string {
  return value == null ? '—' : `${new Intl.NumberFormat('vi-VN').format(value)}đ`;
}
