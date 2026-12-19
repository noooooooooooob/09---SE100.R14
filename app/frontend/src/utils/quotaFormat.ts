import type { ExamQuota } from '../types/examQuota';

function validCount(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function quotaUsage(quota: Pick<ExamQuota, 'actual' | 'used' | 'limit'>) {
  const actual = validCount(quota.actual) ? quota.actual : null;
  const counter = validCount(quota.used) ? quota.used : null;
  const used = actual ?? counter;
  return {
    used,
    remaining: used !== null && validCount(quota.limit) ? Math.max(0, quota.limit - used) : null,
    verified: actual !== null,
    mismatch: actual !== null && counter !== null && actual !== counter,
  };
}

export function formatNumber(n: number | null | undefined): string {
  return validCount(n) ? new Intl.NumberFormat('vi-VN').format(n) : '—';
}

/** "2026-10-01" -> "01/10/2026"; null -> "—". */
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}
