import { useEffect, useState } from 'react';
import type { HealthStation } from '../../../types/doctorAccount';
import { listHealthStations } from '../services/doctorAccountService';

/** Tải danh sách trạm y tế. Lỗi được bỏ qua: ô chọn trạm sẽ bị vô hiệu thay vì chặn cả màn hình. */
export function useHealthStations() {
  const [stations, setStations] = useState<HealthStation[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listHealthStations()
      .then((list) => {
        if (!cancelled) setStations(list);
      })
      .catch(() => {
        /* chưa có endpoint hoặc không tải được: để danh sách rỗng */
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { stations, loaded };
}
