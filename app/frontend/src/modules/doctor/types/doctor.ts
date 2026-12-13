export type DoctorSection = "today" | "reception" | "records" | "referrals";

export type AppointmentStatus = "WAITING" | "IN_PROGRESS" | "COMPLETED";

export interface DoctorAppointment {
  id: string;
  patientId: string;
  fullName: string;
  cccd: string;
  maskedCccd: string;
  maskedPhone: string;
  age: number;
  dateOfBirth: string;
  gender: "Nam" | "Nữ";
  packageName: string;
  time: string;
  slot: "Sáng" | "Chiều";
  status: AppointmentStatus;
  insuranceStatus?: "VERIFIED" | "UNVERIFIED" | "EXPIRED";
  queueNumber?: number;
}

export interface DoctorHealthVisit {
  id: string;
  date: string;
  packageName: string;
  doctorName: string;
  riskLevel: number;
  vitals: {
    bloodPressure: string;
    pulse: number;
    temperature: number;
    bmi: number;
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
  medicineCode: string;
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
}

