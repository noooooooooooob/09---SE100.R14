import axios from "axios";
import axiosClient from "../../../services/api/axiosClient";

export interface PendingReview {
  maTram: string;
  tenTram: string;
  ngayKham: string;
  soPhieu: number;
  maDot?: string;
  kyGiamDinh?: string;
  trangThai?: string;
}

export interface ReviewBatch {
  maTram: string;
  lyDoTuChoi?: string;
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
  tenGoi?: string;
  bacSi?: string;
  mienPhi?: boolean | null;
  danhMuc?: string;
  canDoiChieu?: string;
  canhBao?: string;
  cap?: number;
  referenceCost?: number|null;
  costItems?: {name:string;price:number|null;mandatory:boolean|null;inPackage:boolean;resultCount:number}[];
  chapNhan?: number;
  phanBHYT?: number;
  phanNganSach?: number;
  lyDoGanCo: string | null;
  lyDoXuatToan: string | null;
  ngayKham: string;
  chanDoan: string | null;
  mucNguyCo: number | null;
  maGoi: string;
  hoTen: string | null;
  chiPhi: number | null;
  tyLeBHYT: number | null;
  tienLoai: number;
  phamViXuatToan?: string;
  thieuDuLieu?: string;
  bangChung?: string;
  giaiTrinh?: string;
  canCu?: string;
  maPhieuDK?: string;
  ketLuan?: string;
  tram: string | null;

}

export interface Settlement {
  maTram: string;
  ngayDuyet?: string;
  trangThaiGui?: string;
  lyDoS1?: string;
  maThamChieu?: string;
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
  hoTen: string;
  tuoi: number | null;
  ngayXacNhan?: string;
  bacSi?: string;
  tenGoi?: string;
  gioTaiKham?: string;
  trangThaiTaiKham?: string;
  loiDanSauKham?: string;
  trangThaiGui?: string;
  noiTiepNhan?: string;
  ngayChuyenTuyen?: string;
  hanChuyenTuyen?: string;
  lyDoChuyenTuyen?: string;
  ketLuan?: string;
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

export type ReportType = "coverage" | "disease" | "settlement" | "referrals" | "capacity" | "errors";
export interface ReportRow {
  [key: string]: string | number | null | undefined;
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
  generatedAt: string;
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

export interface Filters {
  region?: string; station?: string; from?: string; to?: string;
  locality?: string; ageFrom?: number; ageTo?: number; level?: number; ageGroup?: string; gender?: string; type?: ReportType;
}
export interface SettlementDetail { records: ReviewRecord[]; configured: boolean; bienBan?: string }
export const managerApi = {
  createBatch: (body: {name:string; station:string; from:string; to:string}) =>
    request<{maDot:string}>(axiosClient.post(ROOT+"/review/batches",body),"Không tạo được đợt"),
  settlement: (batch:string) => request<SettlementDetail>(axiosClient.get(ROOT+"/settlements/"+encodeURIComponent(batch)),"Không tải được chi tiết"),
  send: (batch:string) => request(axiosClient.post(ROOT+"/settlements/"+encodeURIComponent(batch)+"/send"),"Không gửi được"),
  pendingReviews: () => request<PendingReview[]>(axiosClient.get(ROOT+"/review/pending"), "Không tải được phiếu chưa vào đợt"),
  reviewBatches: () => request<ReviewBatch[]>(axiosClient.get(`${ROOT}/review/batches`), "Không tải được đợt giám định"),
  reviewRecords: (batch: string, signal?: AbortSignal) => request<ReviewRecord[]>(axiosClient.get(`${ROOT}/review/batches/${encodeURIComponent(batch)}/records`, { signal }), "Không tải được hồ sơ giám định"),
  loadCompletedRecords: (batch: string) => request<{ added: number }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/load-records`), "Không nạp được hồ sơ khám"),
  approveUnflagged: (batch: string, selected: string[]) => request<{ updated: number }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/approve-unflagged`, selected), "Không cập nhật được hồ sơ"),
  updateReview: (id: string, decision: object) => request<{ message: string }>(axiosClient.put(`${ROOT}/review/results/${id}`, decision), "Không lưu được kết quả giám định"),
  completeReview: (batch: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/review/batches/${encodeURIComponent(batch)}/complete`), "Không thể hoàn tất đợt giám định"),
  settlements: () => request<Settlement[]>(axiosClient.get(`${ROOT}/settlements`), "Không tải được danh sách quyết toán"),
  approveSettlement: (batch: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/settlements/${encodeURIComponent(batch)}/approve`), "Không phê duyệt được quyết toán"),
  rejectSettlement: (batch: string, reason: string) => request<{ message: string }>(axiosClient.post(`${ROOT}/settlements/${encodeURIComponent(batch)}/reject`, { reason }), "Không từ chối được quyết toán"),
  riskFilters: () => request<RiskFilters>(axiosClient.get(`${ROOT}/risks/filters`), "Không tải được bộ lọc trạm y tế"),
  risks: (filters: Filters) => request<RiskRecord[]>(axiosClient.get(ROOT+"/risks",{params:filters}),"Không tải được danh sách nguy cơ"),
  report: (filters: Filters) => request<ManagerReport>(axiosClient.get(ROOT+"/reports",{params:filters}),"Không tạo được báo cáo"),
  saveReportHistory: (filters: Filters) => request(axiosClient.post(ROOT+"/reports/history",filters),"Không lưu được lịch sử"),
};
