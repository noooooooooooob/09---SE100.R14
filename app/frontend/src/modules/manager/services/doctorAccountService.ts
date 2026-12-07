import { http } from '../../../services/http';
import type {
  AccountStatus,
  CreateDoctorAccountPayload,
  DoctorAccount,
  HealthStation,
  PageResponse,
} from '../../../types/doctorAccount';

const BASE = '/api/v1/manager/doctor-accounts';

export interface ListParams {
  keyword?: string;
  status?: AccountStatus | '';
  page: number;
  size: number;
}

export function listDoctorAccounts(params: ListParams): Promise<PageResponse<DoctorAccount>> {
  const query = new URLSearchParams();
  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim());
  if (params.status) query.set('status', params.status);
  query.set('page', String(params.page));
  query.set('size', String(params.size));
  return http<PageResponse<DoctorAccount>>(`${BASE}?${query.toString()}`);
}

export function createDoctorAccount(payload: CreateDoctorAccountPayload): Promise<DoctorAccount> {
  return http<DoctorAccount>(BASE, { method: 'POST', body: JSON.stringify(payload) });
}

export function lockDoctorAccount(id: string): Promise<DoctorAccount> {
  return http<DoctorAccount>(`${BASE}/${id}/lock`, { method: 'PATCH' });
}

export function unlockDoctorAccount(id: string): Promise<DoctorAccount> {
  return http<DoctorAccount>(`${BASE}/${id}/unlock`, { method: 'PATCH' });
}

/** Danh sách trạm y tế cho ô chọn "Trạm y tế" (endpoint backend sẽ bổ sung). */
export function listHealthStations(): Promise<HealthStation[]> {
  return http<HealthStation[]>('/api/v1/manager/health-stations');
}
