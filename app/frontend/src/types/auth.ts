export type Role = "NGUOI_DAN" | "BAC_SI" | "QUAN_LY";

export type Gender = "NAM" | "NU" | "KHAC";

export interface AuthUser {
  id: string;
  identifier: string;
  fullName: string;
  phoneNumber: string | null;
  cccd: string | null;
  healthRecordCode: string | null;
  role: Role;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface LoginResponse extends AuthUser {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
}

export interface RegisterPayload {
  cccd: string;
  fullName: string;
  phoneNumber: string;
  ngaySinh?: string | null;
  gioiTinh?: Gender | null;
  diaChiThuongTru: string;
  password: string;
}

export interface RegisterResponse {
  id: string;
  cccd: string;
  fullName: string;
  phoneNumber: string;
  healthRecordCode: string;
  role: Role;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
