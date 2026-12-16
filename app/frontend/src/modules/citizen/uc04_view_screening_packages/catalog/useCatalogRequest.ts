import { useEffect, useState } from "react";
import axios from "axios";
import axiosClient from "../../../../services/api/axiosClient";

export function useCatalogRequest<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${attempt}:${path}`;
  const [state, setState] = useState<{ key: string; data: T | null; error: string }>(
    { key: "", data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get<T>(path, { signal: controller.signal, timeout: 15000 }).then(response => {
      if (!controller.signal.aborted) setState({ key: requestKey, data: response.data, error: "" });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      const message = axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
        ? error.response.data.message : "Không thể tải gói khám. Vui lòng kiểm tra kết nối và thử lại.";
      setState({ key: requestKey, data: null, error: message });
    });
    return () => controller.abort();
  }, [path, requestKey]);
  return { ...(state.key === requestKey ? state : { data: null, error: "" }), loading: state.key !== requestKey, retry: () => setAttempt(value => value + 1) };
}
