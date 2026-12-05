import { useEffect, useState } from "react";
import axios from "axios";
import axiosClient from "../../../services/api/axiosClient";
import type { CitizenDashboard } from "./dashboard";

export function useCitizenDashboard() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ data: CitizenDashboard | null; error: string }>({
    data: null,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    axiosClient
      .get<CitizenDashboard>("/api/v1/citizen/dashboard", {
        signal: controller.signal,
        timeout: 15000,
      })
      .then((response) => {
        if (!controller.signal.aborted) setState({ data: response.data, error: "" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "Không thể tải tổng quan sức khỏe. Vui lòng kiểm tra kết nối và thử lại.";
        setState({ data: null, error: message });
      });
    return () => controller.abort();
  }, [attempt]);

  return {
    ...state,
    loading: state.data === null && state.error === "",
    retry: () => setAttempt((value) => value + 1),
  };
}
