import axios from "axios";
import axiosClient from "../../../services/api/axiosClient";

export interface ReviewBatch {
  maDot: string;
  kyGiamDinh: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  trangThai: string;
  tongHoSo: number;
  choGiamDinh: number;
  hopLe: number;
  xuatToan: number;
}

export interface ReviewRecord {
  id: string;
  maPhieuKham: string;
  ketQua: string;
  biGanCo: boolean;
  lyDoGanCo: string | null;
  lyDoXuatToan: string | null;
  ngayKham: string;
  chanDoan: string | null;
  mucNguyCo: number | null;
  maGoi: string;
  hoTen: string | null;
  ngaySinh: string | null;
  cccd: string | null;
  tram: string | null;
  trungGoi: boolean;
  saiGoi: boolean;
}

export interface Settlement {
  maQuyetToan: string;
  maDot: string;
  kyGiamDinh: string;
  trangThaiGiamDinh: string;
  trangThai: string;
  tongKinhPhi: number;
  phanBHYT: number;
  phanNganSach: number;
  lyDoTuChoi: string | null;
  tongHoSo: number;
  xuatToan: number;
  ngayBatDau: string;
  ngayKetThuc: string;
}

export interface RiskFilters {
  regions: string[];
  stations: { region: string | null; code: string; name: string }[];
}

export interface RiskRecord {
  maPhieuKham: string;
  maSo: string;
  hoTen: string;
  ngaySinh: string | null;
  tuoi: number | null;
  cccd: string;
  nhomDoiTuong: string | null;
  diaChi: string | null;
  ngayKham: string;
  chanDoan: string | null;
  mucNguyCo: 3 | 4;
  tram: string | null;
  khuVuc: string | null;
  ngayTaiKham: string | null;
  loiDanTaiKham: string | null;
  ngayKe: string | null;
  trangThaiDonThuoc: string | null;
}

export type ReportType = "coverage" | "disease" | "settlement" | "referrals" | "capacity";
export interface ReportRow {
  group: string;
  category: string;
  primaryValue?: number;
  secondaryValue?: number;
  amount?: number;
  bhyt?: number;
  budget?: number;
  totalCases?: number;
  excludedCases?: number;
  total?: number;
  completed?: number;
  inProgress?: number;
  cancelled?: number;
  noShow?: number;
}
export interface ManagerReport {
  type: ReportType;
  from: string;
  to: string;
  rows: ReportRow[];
  totalRows: number;
  note?: string | null;
}

function messageFor(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; detail?: string } | undefined;
    return data?.message ?? data?.detail ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

async function request<T>(promise: Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    return (await promise).data;
  } catch (error) {
    throw new Error(messageFor(error, fallback));
  }
}

const ROOT = "/api/v1/manager";

export const managerApi = {
  reviewBatches: () => request<ReviewBatch[]>(axiosClient.get(`${ROOT}/review/batches`), "Không tải được đợt giám định"),
  reviewRecords: (batch: string, signal?: AbortSignal) => request<ReviewRecord[]>(axiosClient.get(`${ROOT}/review/batches/${encodeURIComponent(batch)}/records`, { signal }), "Không tải được hồ sơ giám định"),
  loadCompletedRecords: (batch: string) => request<{ added: number }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/load-records`), "Không nạp được hồ sơ khám"),
  approveUnflagged: (batch: string) => request<{ updated: number }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/approve-unflagged`), "Không cập nhật được hồ sơ"),
  updateReview: (id: string, result: "HOP_LE" | "XUAT_TOAN", reason: string) => request<{ message: string }>(axiosClient.put(`${ROOT}/review/results/${id}`, { result, reason }), "Không lưu được kết quả giám định"),
  completeReview: (batch: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/complete`), "Không thể hoàn tất đợt giám định"),
  settlements: () => request<Settlement[]>(axiosClient.get(`${ROOT}/settlements`), "Không tải được danh sách quyết toán"),
  approveSettlement: (batch: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/settlements/${encodeURIComponent(batch)}/approve`), "Không phê duyệt được quyết toán"),
  rejectSettlement: (batch: string, reason: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/settlements/${encodeURIComponent(batch)}/reject`, { reason }), "Không từ chối được quyết toán"),
  riskFilters: () => request<RiskFilters>(axiosClient.get(`${ROOT}/risks/filters`), "Không tải được bộ lọc trạm y tế"),
  risks: (filters: { region?: string; station?: string; ageFrom?: string; ageTo?: string }) => request<RiskRecord[]>(axiosClient.get(`${ROOT}/risks`, { params: { region: filters.region || undefined, station: filters.station || undefined, ageFrom: filters.ageFrom || undefined, ageTo: filters.ageTo || undefined } }), "Không tải được danh sách nguy cơ"),
  report: (filters: { type: ReportType; from: string; to: string; region?: string }) => request<ManagerReport>(axiosClient.get(`${ROOT}/reports`, { params: filters }), "Không tạo được báo cáo"),
  saveReportHistory: (type: ReportType, period: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/reports/history`, { type, period }), "Không lưu được thông tin báo cáo"),
};
