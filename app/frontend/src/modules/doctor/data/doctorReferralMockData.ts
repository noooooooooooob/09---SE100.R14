import type { DoctorReferralDraft } from "../types/doctor";

export const DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS = 10;
export const DOCTOR_REFERRAL_CODE = "CT-2026-00123";
export const DOCTOR_REFERRAL_DEFAULT_FACILITY = "Bệnh viện đa khoa Thành phố";

export function createEmptyDoctorReferralDraft(): DoctorReferralDraft {
  return {
    receivingFacility: "",
    referralReason: "",
    medicalHistory: "",
    clinicalProgress: "",
  };
}
