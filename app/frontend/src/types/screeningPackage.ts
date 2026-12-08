export type PackageGender = 'ALL' | 'NAM' | 'NU';

/** Khớp ScreeningPackageResponse ở backend. ageRange = null nghĩa là mọi lứa tuổi. */
export interface ScreeningPackage {
  code: string;
  name: string;
  ageRange: string | null;
  gender: PackageGender;
  cycleMonths: number | null;
  coverageLimit: number | null;
  active: boolean;
}

/** Khớp SaveScreeningPackageRequest ở backend. Mã gói do hệ thống tự sinh. */
export interface SaveScreeningPackagePayload {
  name: string;
  ageRange: string;
  gender: PackageGender;
  cycleMonths: number;
  coverageLimit: number;
}
