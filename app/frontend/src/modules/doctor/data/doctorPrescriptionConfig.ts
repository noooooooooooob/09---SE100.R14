import type { DoctorPrescriptionDraft } from "../types/doctor";

export function createEmptyDoctorPrescriptionDraft(): DoctorPrescriptionDraft {
  return { items: [], instructions: "" };
}
