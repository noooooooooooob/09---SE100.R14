export type ReferralSendStatus = "PENDING" | "SENT" | "ACCEPTED" | "REJECTED";

export interface DoctorReferralRecord {
  code: string;
  patient: { name: string; gender: "Nam" | "Nữ"; age: number; maskedCccd: string; bloodType: string };
  createdAt: Date;
  validUntil: Date;
  sendStatus: ReferralSendStatus;
  sentAt?: Date;
  responseAt?: Date;
  externalReference?: string;
  rejectionReason?: string;
  facility: string;
  facilityLevel: string;
  specialty: string;
  creator: string;
  riskLevel: 1 | 2 | 3 | 4;
  reason: string;
  medicalHistory: string;
  clinicalProgress: string;
  measurements: Array<{ label: string; value: string }>;
  medications: Array<{ name: string; instructions: string }>;
  allergies: string[];
}

function atMidnight(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function getReferralDaysRemaining(validUntil: Date, referenceDate = new Date()) {
  const today = atMidnight(referenceDate).getTime();
  return Math.ceil((atMidnight(validUntil).getTime() - today) / 86_400_000);
}

export function formatReferralDate(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
