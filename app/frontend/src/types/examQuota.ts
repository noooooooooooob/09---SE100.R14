/** Khớp ExamQuotaResponse ở backend. Ngày dạng yyyy-MM-dd; null = áp dụng mọi ngày (chỉ tiêu cũ). */
export interface ExamQuota {
  id: string;
  period: string; // "Đợt khám"
  stationCode: string;
  stationName: string | null;
  limit: number;
  used: number;
  startDate: string | null;
  endDate: string | null;
}

/** Khớp SaveExamQuotaRequest ở backend. */
export interface SaveExamQuotaPayload {
  period: string;
  stationCode: string;
  limit: number;
  startDate: string;
  endDate: string;
}
