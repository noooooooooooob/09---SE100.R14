export type AccountStatus = 'HOAT_DONG' | 'KHOA';

/** Khớp DoctorAccountResponse ở backend. */
export interface DoctorAccount {
  id: string;
  identifier: string;
  fullName: string;
  phoneNumber: string | null;
  ngaySinh: string | null; // yyyy-MM-dd
  gioiTinh: string | null;
  maBacSi: string | null;
  soChungChi: string | null;
  chuyenKhoa: string | null;
  trangThaiHanhNghe: string | null;
  status: AccountStatus;
  maTram: string | null;
  tenTram?: string | null;
}

/** Khớp PageResponse ở backend (page tính từ 0). */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Dữ liệu form tạo tài khoản bác sĩ gửi tới API quản lý. */
export interface DoctorDetails {
  ngaySinh: string;
  gioiTinh: string;
  fullName: string;
  phoneNumber: string;
  soChungChi: string;
  chuyenKhoa: string;
  maTram: string;
}

export interface CreateDoctorAccountPayload extends DoctorDetails {
  identifier?: string;
  maBacSi: string;
  password: string;
}

export interface HealthStation {
  id: string;
  name: string;
}
