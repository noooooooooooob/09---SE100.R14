import { http } from '../../../services/http';
import type { ExamQuota, SaveExamQuotaPayload } from '../../../types/examQuota';

const BASE = '/api/v1/manager/exam-quotas';

export function listExamQuotas(): Promise<ExamQuota[]> {
  return http<ExamQuota[]>(BASE);
}

export function createExamQuota(payload: SaveExamQuotaPayload): Promise<ExamQuota> {
  return http<ExamQuota>(BASE, { method: 'POST', body: JSON.stringify(payload) });
}

export function updateExamQuota(id: string, payload: SaveExamQuotaPayload): Promise<ExamQuota> {
  return http<ExamQuota>(`${BASE}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) });
}
