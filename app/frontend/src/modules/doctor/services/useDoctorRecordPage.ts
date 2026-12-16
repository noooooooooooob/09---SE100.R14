import { useEffect, useState } from "react";
import { doctorRequestError, type DoctorPage } from "./doctorApi";

export function useDoctorRecordPage<T>(load: (page: number, signal: AbortSignal) => Promise<DoctorPage<T>>) {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<DoctorPage<T> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    load(page, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(doctorRequestError(reason, "Không tải được danh sách."));
    });
    return () => controller.abort();
  }, [load, page]);

  function goToPage(next: number) {
    setResult(null);
    setError("");
    setPage(next);
  }

  return { page, result, error, goToPage };
}
