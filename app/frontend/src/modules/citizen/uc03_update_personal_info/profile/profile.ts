import type { Gender } from "../../../../types/auth";

export interface CitizenProfile {
  fullName: string;
  dateOfBirth: string | null;
  gender: Gender | null;
  maskedCccd: string | null;
  phoneNumber: string | null;
  maskedHealthRecordCode: string | null;
  permanentAddress: string | null;
  temporaryAddress: string | null;
}

export interface UpdateCitizenProfile {
  phoneNumber: string;
  permanentAddress: string;
  temporaryAddress: string | null;
}

export interface CitizenProfileForm {
  phoneNumber: string;
  permanentAddress: string;
  temporaryAddress: string;
}
