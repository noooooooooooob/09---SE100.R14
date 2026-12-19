/// <reference types="vite/client" />

/**
 * Client HTTP tối giản. Nếu dự án đã có axios instance / fetch wrapper riêng
 * (trong services/ hoặc config/) thì sửa file này, hoặc đổi import trong
 * modules/manager/services/doctorAccountService.ts cho dùng client sẵn có.
 */
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:8081';

/** SỬA 1 dòng này nếu token (LoginResponse.token) của bạn lưu ở nơi/khóa khác. */
export const getToken = (): string | null => localStorage.getItem('ehr_access_token');

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function readErrorMessage(res: Response): Promise<string> {
  const fallback = res.status === 500
    ? 'Máy chủ không xử lý được yêu cầu (HTTP 500). Nếu lỗi lặp lại, vui lòng báo quản trị viên.'
    : res.status === 401
      ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : res.status === 403
        ? 'Bạn không có quyền thực hiện thao tác này.'
        : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  try {
    const body: unknown = await res.json();
    if (body && typeof body === 'object') {
      const b = body as Record<string, unknown>;
      if (typeof b.message === 'string' && b.message) return b.message;
      if (typeof b.detail === 'string' && b.detail) return b.detail;
      if (typeof b.error === 'string' && b.error && b.error !== 'Internal Server Error') return b.error;
      if (Array.isArray(b.errors) && b.errors.length > 0) {
        return b.errors.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('; ');
      }
    }
  } catch {
    /* thân phản hồi không phải JSON */
  }
  return fallback;
}

export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401 && token === getToken()) window.dispatchEvent(new Event('auth:unauthorized'));
  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
