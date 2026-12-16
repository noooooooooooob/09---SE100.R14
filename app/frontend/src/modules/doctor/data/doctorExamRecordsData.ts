import { displayDate, type HealthRecord } from "../../citizen/health-record/healthRecord";
import type { DoctorExamDetail } from "../services/doctorApi";

export interface DoctorExamRecord {
  id: string;
  date: string;
  patient: {
    fullName: string;
    description: string;
  };
  packageName: string;
  status: string;
  riskLevel: 1 | 2 | 3 | 4 | null;
  bloodType: string;
  allergies: string[];
  chronicConditions: string[];
  vaccinations: string[];
  vitals: Array<{ label: string; value: string; assessment?: string }>;
  labResults: Array<{ name: string; value: string; unit: string; assessment?: string }>;
  diagnosis: string;
  advice: string;
  followUp?: { date: string; time: string; note?: string };
  prescriptions: Array<{ name: string; dosage: string; timing: string; duration: string }>;
  referral?: { code: string; facility: string; validUntil: string; reason: string };
}

export function examStatusLabel(status: string) {
  if (status === "HOAN_TAT") return "Đã hoàn tất";
  if (status === "DANG_KHAM") return "Đang khám";
  return status || "Chưa ghi nhận";
}

export function presentExam(detail: DoctorExamDetail, history: HealthRecord | null): DoctorExamRecord {
  const { exam, vitals, followUps, referral, prescription } = detail;
  const person = history?.demographics;
  const notes = (type: string) => (history?.medicalNotes ?? [])
    .filter((note) => (note.type ?? "").normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().replaceAll(" ", "_").includes(type))
    .flatMap((note) => note.content || []);
  const measurements: [string, number | string | null | undefined, string][] = [
    ["Chiều cao", vitals?.heightCm, "cm"], ["Cân nặng", vitals?.weightKg, "kg"],
    ["Vòng eo", vitals?.waistCm, "cm"],
    ["Huyết áp", vitals?.systolic != null && vitals?.diastolic != null ? `${vitals.systolic}/${vitals.diastolic}` : null, "mmHg"],
    ["Mạch", vitals?.heartRate, "lần/phút"], ["Nhiệt độ", vitals?.temperatureC, "°C"], ["BMI", vitals?.bmi, ""],
  ];
  const followUp = followUps[0];

  return {
    id: exam.code,
    date: displayDate(exam.examinedAt),
    patient: {
      fullName: exam.patientName || person?.fullName || "Chưa có tên",
      description: [person?.gender, person?.maskedCccd && `CCCD ${person.maskedCccd}`].filter(Boolean).join(" · "),
    },
    packageName: exam.packageCode || "—",
    status: exam.status,
    riskLevel: exam.riskLevel,
    bloodType: history?.bloodType || "Chưa ghi nhận",
    allergies: notes("DI_UNG"),
    chronicConditions: notes("MAN_TINH"),
    vaccinations: (history?.immunizations ?? []).flatMap((entry) => entry.vaccineName || []),
    vitals: measurements.flatMap(([label, value, unit]) => value == null ? [] : [{ label, value: [value, unit].filter(Boolean).join(" ") }]),
    labResults: detail.labResults.map((lab) => ({ name: lab.name || "—", value: lab.value || "—", unit: lab.unit || "" })),
    diagnosis: detail.conclusion || "Chưa ghi nhận",
    advice: detail.advice || "Chưa ghi nhận",
    followUp: followUp && { date: displayDate(followUp.date), time: followUp.time?.slice(0, 5) || "", note: followUp.advice ?? undefined },
    prescriptions: (prescription?.medicines ?? []).map((item) => ({
      name: item.name || item.code,
      dosage: item.dosage || "—",
      timing: item.instruction || "—",
      duration: item.days == null ? "—" : `${item.days} ngày`,
    })),
    referral: referral ? {
      code: referral.code, facility: referral.receivingFacility || "—", validUntil: displayDate(referral.validUntil),
      reason: referral.referralReason || "—",
    } : undefined,
  };
}
