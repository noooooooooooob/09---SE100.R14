import { http } from '../../../services/http';
import type { SaveScreeningPackagePayload, ScreeningPackage } from '../../../types/screeningPackage';

const BASE = '/api/v1/manager/screening-packages';
const url = (code: string) => `${BASE}/${encodeURIComponent(code)}`;

export type ServiceDefinition = {
  code: string;
  name: string;
  resultType: 'NUMBER' | 'MULTI_VALUE' | 'TEXT' | 'CHOICE' | 'UNSPECIFIED';
};

export function loadPackageCatalog() {
  return http<{ groups: string[]; services: ServiceDefinition[] }>(BASE + '/catalog');
}

export function listScreeningPackages(keyword?: string): Promise<ScreeningPackage[]> {
  const query = new URLSearchParams();
  if (keyword?.trim()) query.set('keyword', keyword.trim());
  const qs = query.toString();
  return http<ScreeningPackage[]>(qs ? `${BASE}?${qs}` : BASE);
}

export function createScreeningPackage(payload: SaveScreeningPackagePayload): Promise<ScreeningPackage> {
  return http<ScreeningPackage>(BASE, { method: 'POST', body: JSON.stringify(payload) });
}

export function updateScreeningPackage(code: string, payload: SaveScreeningPackagePayload): Promise<ScreeningPackage> {
  return http<ScreeningPackage>(url(code), { method: 'PUT', body: JSON.stringify(payload) });
}

export function deactivateScreeningPackage(code: string): Promise<ScreeningPackage> {
  return http<ScreeningPackage>(`${url(code)}/deactivate`, { method: 'PATCH' });
}

export function activateScreeningPackage(code: string): Promise<ScreeningPackage> {
  return http<ScreeningPackage>(`${url(code)}/activate`, { method: 'PATCH' });
}
