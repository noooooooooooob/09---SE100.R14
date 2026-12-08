import { useCallback, useEffect, useState } from 'react';
import type { ExamQuota } from '../../../types/examQuota';
import { listExamQuotas } from '../services/examQuotaService';

/** Tải toàn bộ danh sách chỉ tiêu khám (số lượng ít nên không phân trang). */
export function useExamQuotas() {
  const [data, setData] = useState<ExamQuota[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listExamQuotas()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được danh sách');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { data, loading, error, reload };
}
