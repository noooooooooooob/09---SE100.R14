import { useCallback, useEffect, useState } from 'react';
import type { ScreeningPackage } from '../../../types/screeningPackage';
import { listScreeningPackages } from '../services/screeningPackageService';
import { useDebounced } from './useDebounced';

/** Tải danh sách gói khám theo từ khóa tìm kiếm (không phân trang vì số gói ít). */
export function useScreeningPackages() {
  const [keyword, setKeyword] = useState('');
  const [data, setData] = useState<ScreeningPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedKeyword = useDebounced(keyword, 350);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listScreeningPackages(debouncedKeyword)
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
  }, [debouncedKeyword, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { keyword, setKeyword, data, loading, error, reload };
}
