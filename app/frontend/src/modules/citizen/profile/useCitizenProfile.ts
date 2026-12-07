import { useEffect, useState } from "react";
import axios from "axios";
import type { CitizenProfile, UpdateCitizenProfile } from "./profile";
import { profileApi } from "./profileApi";

function responseMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  return "Không thể tải hoặc lưu thông tin hồ sơ. Vui lòng thử lại.";
}

export function useCitizenProfile() {
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    profileApi.get(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setProfile(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(responseMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  const save = async (payload: UpdateCitizenProfile) => {
    setSaving(true);
    setError("");
    try {
      const updated = await profileApi.update(payload);
      setProfile(updated);
      return true;
    } catch (cause) {
      setError(responseMessage(cause));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    profile,
    loading,
    saving,
    error,
    save,
    retry: () => setAttempt(value => value + 1),
  };
}
