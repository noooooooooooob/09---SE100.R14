import type { DoctorReferralDraft } from "../types/doctor";

export const DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS = 10;

export function createEmptyDoctorReferralDraft(): DoctorReferralDraft {
  return {
    receivingFacility: "",
    referralReason: "",
    medicalHistory: "",
    clinicalProgress: "",
  };
}
