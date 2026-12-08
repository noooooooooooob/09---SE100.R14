export function formatNumber(n: number): string {
  return new Intl.NumberFormat('vi-VN').format(n);
}

/** "2026-10-01" -> "01/10/2026"; null -> "—". */
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}
