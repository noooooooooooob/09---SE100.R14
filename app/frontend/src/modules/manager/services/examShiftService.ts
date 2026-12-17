import { http } from "../../../services/http";
import type { ExamShift, ExamShiftInput, ShiftDoctor } from "../../../types/examShift";

const BASE = "/api/v1/manager/exam-shifts";

export function listExamShifts(date: string, stationCode: string, signal: AbortSignal) {
  const query = new URLSearchParams({ date });
  if (stationCode) query.set("stationCode", stationCode);
  return http<ExamShift[]>(`${BASE}?${query}`, { signal });
}

export function listShiftDoctors(stationCode: string, signal: AbortSignal) {
  const query = new URLSearchParams({ stationCode });
  return http<ShiftDoctor[]>(`${BASE}/doctors?${query}`, { signal });
}

export function saveExamShift(input: ExamShiftInput, id?: string) {
  return http<ExamShift>(id ? `${BASE}/${encodeURIComponent(id)}` : BASE, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(input),
  });
}
