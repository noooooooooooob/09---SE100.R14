import axios from "axios";
import axiosClient from "../api/axiosClient";
import type {
  AuthUser,
  ChangePasswordPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
} from "../../types/auth";

function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; detail?: string; error?: string }
      | undefined;
    return data?.message || data?.detail || data?.error || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export const authApi = {
  login: async (credentials: LoginPayload): Promise<LoginResponse> => {
    try {
      const response = await axiosClient.post<LoginResponse>(
        "/api/v1/auth/login",
        credentials
      );
      return response.data;
    } catch (err) {
      throw new Error(getErrorMessage(err, "Sai tài khoản hoặc mật khẩu"));
    }
  },

  register: async (payload: RegisterPayload): Promise<RegisterResponse> => {
    try {
      const response = await axiosClient.post<RegisterResponse>(
        "/api/v1/auth/register",
        payload
      );
      return response.data;
    } catch (err) {
      throw new Error(getErrorMessage(err, "Đăng ký thất bại"));
    }
  },

  me: async (): Promise<AuthUser> => {
    try {
      const response = await axiosClient.get<AuthUser>("/api/v1/auth/me");
      return response.data;
    } catch (err) {
      throw new Error(
        getErrorMessage(err, "Không thể tải thông tin tài khoản")
      );
    }
  },

  logout: async (token: string): Promise<void> => {
    const url = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8081") + "/api/v1/auth/logout";
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok || response.status === 401) return;
    } catch {
      // Keep the local session available so the user can try again.
    }
    throw new Error("Chưa thể đăng xuất. Kiểm tra kết nối và thử lại.");
  },

  changePassword: async (
    payload: ChangePasswordPayload
  ): Promise<{ message: string }> => {
    try {
      const response = await axiosClient.post<{ message: string }>(
        "/api/v1/auth/change-password",
        payload
      );
      return response.data;
    } catch (err) {
      throw new Error(getErrorMessage(err, "Đổi mật khẩu thất bại"));
    }
  },
};
