import { http } from '../../../services/http';
import type { AdjustLimitPayload, ScheduleOverview, TransferPayload } from '../../../types/scheduleCoordination';

const BASE = '/api/v1/manager/schedule-coordination';

export function getScheduleOverview(date: string): Promise<ScheduleOverview> {
  return http<ScheduleOverview>(`${BASE}?date=${encodeURIComponent(date)}`);
}

/** Luồng 5a: đổi định mức của một bác sĩ trong một ngày. Trả về tình hình mới của ngày đó. */
export function adjustDailyLimit(payload: AdjustLimitPayload): Promise<ScheduleOverview> {
  return http<ScheduleOverview>(`${BASE}/daily-limit`, { method: 'PUT', body: JSON.stringify(payload) });
}

/** Luồng 5b: chuyển N lịch hẹn từ ca nguồn sang ca đích. Trả về tình hình mới của ngày đó. */
export function transferAppointments(payload: TransferPayload): Promise<ScheduleOverview> {
  return http<ScheduleOverview>(`${BASE}/transfer`, { method: 'POST', body: JSON.stringify(payload) });
}
