export type InsuranceStatus =
  | "VALID"
  | "INVALID"
  | "EXPIRED"
  | "NO_CARD"
  | "NOT_CHECKED";

export interface CitizenDashboard {
  fullName: string;
  maskedCccd: string | null;
  maskedHealthRecordCode: string | null;
  healthRecordUpdatedAt: string | null;
  contact: {
    complete: boolean;
    phonePresent: boolean;
    addressPresent: boolean;
  };
  screening: {
    calendarYear: number;
    annualLimit: number;
    completedThisYear: number;
    reservedThisYear: number;
    remainingThisYear: number;
    insuranceStatus: InsuranceStatus;
  };
  latestExam: {
    bmi: number | null;
    examinedAt: string | null;
    confirmedRiskLevel: number | null;
  } | null;
  upcomingAppointment: {
    registrationCode: string;
    packageName: string;
    date: string;
    startTime: string | null;
    endTime: string | null;
    clinicName: string;
    status: string;
    qrAvailable: boolean;
  } | null;
}

export function formatDate(value: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "Chưa có dữ liệu";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có dữ liệu";
  return new Intl.DateTimeFormat("vi-VN", options ?? {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatAppointmentDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function insuranceStatusLabel(status: InsuranceStatus) {
  switch (status) {
    case "VALID":
      return "Đã đối soát hợp lệ";
    case "INVALID":
      return "Đối soát không hợp lệ";
    case "EXPIRED":
      return "Thẻ đã hết hạn";
    case "NO_CARD":
      return "Chưa có thông tin thẻ BHYT";
    default:
      return "Chưa có dữ liệu đối soát";
  }
}

export function confirmedRiskLabel(level: number | null) {
  switch (level) {
    case 1:
      return "Bình thường";
    case 2:
      return "Nguy cơ thấp";
    case 3:
      return "Nguy cơ trung bình";
    case 4:
      return "Nguy cơ cao";
    default:
      return "Chưa có phân loại của bác sĩ";
  }
}
