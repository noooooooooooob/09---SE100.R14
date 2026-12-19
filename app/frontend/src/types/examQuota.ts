/** Khớp ExamQuotaResponse ở backend. Ngày dạng yyyy-MM-dd; null = áp dụng mọi ngày (chỉ tiêu cũ). */
export interface ExamQuota {
  /** API cũ chỉ trả bộ đếm used. */
  actual?: number | null;
  id: string;
  area?: string | null;
  period: string; // "Đợt khám"
  stationCode: string;
  stationName: string | null;
  limit: number;
  used: number | null;
  startDate: string | null;
  endDate: string | null;
}

/** Khớp SaveExamQuotaRequest ở backend. */
export interface SaveExamQuotaPayload {
  area?: string;
  period: string;
  stationCode: string;
  limit: number;
  startDate: string;
  endDate: string;
}
