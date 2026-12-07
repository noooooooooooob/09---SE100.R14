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
  /** Chưa có ở backend: sẽ bổ sung khi thêm liên kết bác sĩ - trạm y tế. */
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

/** Khớp CreateDoctorAccountRequest ở backend. Mã bác sĩ do hệ thống tự sinh. */
export interface CreateDoctorAccountPayload {
  fullName: string;
  soChungChi: string;
  password: string;
  idTram?: string;
}

export interface HealthStation {
  id: string;
  name: string;
}
