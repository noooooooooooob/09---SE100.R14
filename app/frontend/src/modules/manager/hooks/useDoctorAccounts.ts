import { useCallback, useEffect, useState } from 'react';
import type { DoctorAccount, PageResponse } from '../../../types/doctorAccount';
import { listDoctorAccounts } from '../services/doctorAccountService';
import { useDebounced } from './useDebounced';

const PAGE_SIZE = 10;

/** Tải danh sách bác sĩ theo từ khóa tìm kiếm và trang hiện tại. */
export function useDoctorAccounts() {
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<DoctorAccount> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const debouncedKeyword = useDebounced(keyword, 350);

  // Đổi từ khóa thì về trang đầu.
  useEffect(() => {
    setPage(0);
  }, [debouncedKeyword]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listDoctorAccounts({ keyword: debouncedKeyword, page, size: PAGE_SIZE })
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
  }, [debouncedKeyword, page, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  /** Sau khi tạo mới: về trang đầu để thấy bản ghi mới. */
  const reloadFirstPage = useCallback(() => {
    if (page === 0) setReloadKey((k) => k + 1);
    else setPage(0);
  }, [page]);

  return { keyword, setKeyword, page, setPage, data, loading, error, reload, reloadFirstPage };
}
