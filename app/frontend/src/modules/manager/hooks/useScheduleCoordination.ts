import { useCallback, useEffect, useState } from 'react';
import type { ScheduleOverview } from '../../../types/scheduleCoordination';
import { getScheduleOverview } from '../services/scheduleCoordinationService';

/** Tải tình hình lịch khám của một ngày. setData dùng để áp kết quả trả về sau khi điều chỉnh. */
export function useScheduleCoordination(date: string) {
  const [result, setResult] = useState<{
    date: string;
    data: ScheduleOverview | null;
    error: string | null;
  } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    getScheduleOverview(date)
      .then((res) => {
        if (!cancelled) setResult({ date, data: res, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setResult({ date, data: null, error: err instanceof Error ? err.message : 'Không tải được lịch khám' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [date, reloadKey]);

  const reload = useCallback(() => {
    setResult(null);
    setReloadKey((k) => k + 1);
  }, []);

  const current = result?.date === date ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: current === null,
    setData: (data: ScheduleOverview) => setResult({ date: data.date, data, error: null }),
    reload,
  };
}
