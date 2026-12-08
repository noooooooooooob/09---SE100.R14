import { useCallback, useEffect, useState } from 'react';
import type { ScheduleOverview } from '../../../types/scheduleCoordination';
import { getScheduleOverview } from '../services/scheduleCoordinationService';

/** Tải tình hình lịch khám của một ngày. setData dùng để áp kết quả trả về sau khi điều chỉnh. */
export function useScheduleCoordination(date: string) {
  const [data, setData] = useState<ScheduleOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getScheduleOverview(date)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Không tải được lịch khám');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { data, setData, loading, error, reload };
}
