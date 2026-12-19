export type PackageGender = 'ALL' | 'NAM' | 'NU' | 'KHAC' | 'NAM_NU' | 'UNKNOWN';
export interface Indication { id?: string; serviceCode?: string | null; name: string; price: number; mandatory: boolean }

/** Khớp ScreeningPackageResponse ở backend. ageRange = null nghĩa là mọi lứa tuổi. */
export interface ScreeningPackage {
  code: string;
  indications: Indication[];
  name: string;
  ageRange: string | null;
  gender: PackageGender;
  targetGroups: string[];
  cycleMonths: number | null;
  coverageLimit: number | null;
  active: boolean;
}

/** Khớp SaveScreeningPackageRequest ở backend. Mã gói do hệ thống tự sinh. */
export interface SaveScreeningPackagePayload {
  code?: string;
  active: boolean;
  indications: Indication[];
  name: string;
  ageRange: string;
  gender: PackageGender;
  targetGroups: string;
  cycleMonths: number;
  coverageLimit: number;
}
