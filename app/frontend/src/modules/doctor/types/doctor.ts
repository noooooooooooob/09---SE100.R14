export type DoctorSection = "today" | "reception" | "shared-record" | "records" | "referrals" | "account";

export type AppointmentStatus = "WAITING" | "IN_PROGRESS" | "COMPLETED";
export type ReceptionMethod = "QR" | "CCCD";

export interface DoctorAppointment {
  id: string;
  patientId: string;
  fullName: string;
  maskedCccd: string;
  maskedPhone: string;
  age: number | null;
  dateOfBirth: string;
  gender: string;
  packageName: string;
  time: string;
  slot: "Sáng" | "Chiều";
  status: AppointmentStatus;
  insuranceStatus?: "VERIFIED" | "UNVERIFIED" | "EXPIRED" | "INVALID";
  coverageSource?: "BHYT" | "NGAN_SACH" | null;
  queueNumber?: number | null;
  examCode?: string | null;
}

export interface DoctorHealthVisit {
  id: string;
  date: string;
  packageName: string;
  doctorName: string;
  riskLevel: number | null;
  vitals: {
    bloodPressure: string;
    pulse: number | null;
    temperature: number | null;
    bmi: number | null;
  };
  testResults: Array<{ name: string; value: string }>;
  conclusion: string;
  advice: string;
  prescriptions: Array<{ name: string; directions: string; duration: string }>;
}

export interface DoctorVitalsDraft {
  heightCm: string;
  weightKg: string;
  waistCm: string;
  systolic: string;
  diastolic: string;
  pulse: string;
  temperatureC: string;
  labResults: Record<string, string>;
}

export type DoctorRiskLevel = 1 | 2 | 3 | 4;

export interface DoctorConclusionDraft {
  riskLevel: DoctorRiskLevel | null;
  adjustmentReason: string;
  conclusion: string;
}

export interface DoctorReferralDraft {
  receivingFacility: string;
  referralReason: string;
  medicalHistory: string;
  clinicalProgress: string;
}

export interface DoctorPrescriptionLineDraft {
  id: string;
  medicineCode?: string;
  medicineName: string;
  unit: string;
  quantity: string;
  dosage: string;
  usage: string;
  days: string;
}

export interface DoctorPrescriptionDraft {
  items: DoctorPrescriptionLineDraft[];
  instructions: string;
}

export interface DoctorExamCompletionDraft {
  advice: string;
  followUpScheduled: boolean;
  followUpDate: string;
  followUpTime: string;
  noPrescription: boolean;
  noReferral: boolean;
  confirmed: boolean;
}

export interface DoctorLayoutContext {
  section: DoctorSection;
  setSection: (section: DoctorSection) => void;
  activeAppointment: DoctorAppointment | null;
  setActiveAppointment: (appointment: DoctorAppointment | null) => void;
  intakeSessionKey: number;
  lookupMode: ReceptionMethod;
  setLookupMode: (mode: ReceptionMethod) => void;
  stationName: string;
  setStationName: (station: string) => void;
}
