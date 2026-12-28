import { isAxiosError } from "axios";
import axiosClient from "../../../services/api/axiosClient";
import type { HealthRecord } from "../../citizen/uc07_view_electronic_health_record/health-record/healthRecord";
import type {
  DoctorAppointment, DoctorConclusionDraft, DoctorExamCompletionDraft, DoctorIndication, DoctorLabResult, DoctorPrescriptionDraft,
  DoctorReferralDraft, DoctorRiskLevel, DoctorVitalsDraft, ReceptionMethod,
} from "../types/doctor";

const base = "/api/v1/doctor";
const examPath = (code: string) => `${base}/exams/${encodeURIComponent(code)}`;

type HealthExam = HealthRecord["exams"][number];
type AppointmentPayload = Omit<DoctorAppointment, "fullName" | "dateOfBirth" | "gender" | "maskedCccd" | "maskedPhone"> & {
  fullName: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  maskedCccd: string | null;
  maskedPhone: string | null;
};

export interface ReceptionProof {
  method: ReceptionMethod;
  value: string;
}

export interface DoctorSchedule {
  date: string;
  stationCode: string;
  stationName: string;
  dailyLimit: number;
  appointments: DoctorAppointment[];
}

export interface DoctorExamSummary {
  code: string;
  appointmentCode: string | null;
  examinedAt: string;
  packageCode: string;
  status: string;
  riskLevel: DoctorRiskLevel | null;
  patientId: string | null;
  patientName: string | null;
}

export interface DoctorReferral {
  code: string;
  examCode: string;
  receivingFacility: string | null;
  referralReason: string;
  medicalHistory: string | null;
  clinicalProgress: string | null;
  createdAt: string;
  validUntil: string | null;
  sendStatus: "PENDING" | "SENT" | "ACCEPTED" | "REJECTED";
}

export interface DoctorMedicine {
  code: string;
  name: string;
  unit: string;
}

export interface DoctorExamDetail {
  exam: DoctorExamSummary;
  suggestedRiskLevel: DoctorRiskLevel | null;
  adjustmentReason: string | null;
  conclusion: string | null;
  conclusionDraft: {
    riskLevel: DoctorRiskLevel | null;
    adjustmentReason: string | null;
    conclusion: string;
  } | null;
  advice: string | null;
  vitals: HealthExam["vitals"];
  labResults: DoctorLabResult[];
  indications: DoctorIndication[];
  alerts: HealthExam["alerts"];
  prescription: HealthExam["prescriptions"][number] | null;
  referral: DoctorReferral | null;
  followUps: (HealthExam["followUps"][number] & { time: string | null })[];
}

export interface DoctorRiskRuleStatus {
  configuredMetrics: string[];
}

export interface DoctorPage<T> {
  content: T[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

export interface DoctorSharedHealthRecord {
  shareType: "QR" | "OTP" | string;
  createdAt: string;
  expiresAt: string;
  accessedAt: string;
  record: HealthRecord;
}

function mapAppointment(row: AppointmentPayload): DoctorAppointment {
  return {
    ...row,
    fullName: row.fullName || "Chưa có tên",
    dateOfBirth: row.dateOfBirth ?? "",
    gender: row.gender ?? "",
    maskedCccd: row.maskedCccd ?? "",
    maskedPhone: row.maskedPhone ?? "",
  };
}

export function doctorRequestError(error: unknown, fallback: string) {
  if (isAxiosError<{ message?: string }>(error)) return error.response?.data?.message || fallback;
  return error instanceof Error ? error.message : fallback;
}

const measuredNumber = (value: string) => value.trim() === "" ? null : Number(value.trim().replace(",", "."));

export const doctorApi = {
  async riskRuleStatus(signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorRiskRuleStatus>(`${base}/risk-rules/status`, { signal });
    return data;
  },
  async today(signal?: AbortSignal): Promise<DoctorSchedule> {
    const { data } = await axiosClient.get<Omit<DoctorSchedule, "appointments"> & { appointments: AppointmentPayload[] }>(
      `${base}/appointments/today`, { signal },
    );
    return { ...data, appointments: data.appointments.map(mapAppointment) };
  },
  async lookup(proof: ReceptionProof) {
    const { data } = await axiosClient.post<AppointmentPayload>(`${base}/reception/lookup`, proof);
    return mapAppointment(data);
  },
  async checkIn(proof: ReceptionProof, expectedAppointmentId: string) {
    const { data } = await axiosClient.post<AppointmentPayload>(`${base}/reception/check-in`, {
      ...proof, expectedAppointmentId,
    });
    return mapAppointment(data);
  },
  async exam(code: string, signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorExamDetail>(examPath(code), { signal });
    return data;
  },
  async history(code: string, signal?: AbortSignal) {
    const { data } = await axiosClient.get<HealthRecord>(`${examPath(code)}/history`, { signal });
    return data;
  },
  async exams(page: number, signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorPage<DoctorExamSummary>>(`${base}/exams`, { params: { page }, signal });
    return data;
  },
  async referrals(page: number, signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorPage<DoctorReferral>>(`${base}/referrals`, { params: { page }, signal });
    return data;
  },
  async referral(code: string, signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorReferral>(`${base}/referrals/${encodeURIComponent(code)}`, { signal });
    return data;
  },
  async medicines(query: string, signal?: AbortSignal) {
    const { data } = await axiosClient.get<DoctorMedicine[]>(`${base}/medicines`, { params: { query }, signal });
    return data;
  },
  async saveVitals(code: string, { indicationResults, ...vitals }: DoctorVitalsDraft) {
    const payload = Object.fromEntries(Object.entries(vitals).map(([field, value]) => [field, measuredNumber(value)]));
    const { data } = await axiosClient.put<DoctorExamDetail>(`${examPath(code)}/vitals`, { ...payload, indicationResults });
    return data;
  },
  async saveConclusion(code: string, draft: DoctorConclusionDraft) {
    const { data } = await axiosClient.put<DoctorExamDetail>(`${examPath(code)}/conclusion`, draft);
    return data;
  },
  async saveConclusionDraft(code: string, draft: DoctorConclusionDraft) {
    const { data } = await axiosClient.put<DoctorExamDetail>(`${examPath(code)}/conclusion/draft`, draft);
    return data;
  },
  async savePrescription(code: string, draft: DoctorPrescriptionDraft) {
    const { data } = await axiosClient.put<DoctorExamDetail>(`${examPath(code)}/prescription`, {
      instructions: draft.instructions,
      items: draft.items.map(({ medicineCode, quantity, dosage, usage, days }) => ({
        medicineCode, quantity: Number(quantity), dosage, usage, days: Number(days),
      })),
    });
    return data;
  },
  async saveReferral(code: string, draft: DoctorReferralDraft) {
    const { data } = await axiosClient.put<DoctorReferral>(`${examPath(code)}/referral`, draft);
    return data;
  },
  async complete(code: string, draft: DoctorExamCompletionDraft) {
    const timeMatch = /^(\d{1,2}):(\d{1,2})$/.exec(draft.followUpTime.trim()) ?? /^(\d{2})(\d{2})$/.exec(draft.followUpTime.trim());
    const formattedTime = timeMatch
      ? `${timeMatch[1].padStart(2, "0")}:${timeMatch[2].padStart(2, "0")}`
      : draft.followUpTime.trim();
    const { data } = await axiosClient.post<DoctorExamDetail>(`${examPath(code)}/complete`, {
      ...draft,
      followUpDate: draft.followUpScheduled ? draft.followUpDate : null,
      followUpTime: draft.followUpScheduled ? formattedTime : null,
    });
    return data;
  },
  async lookupSharedRecord(code: string) {
    const { data } = await axiosClient.post<DoctorSharedHealthRecord>(`${base}/shared-records/lookup`, { code });
    return data;
  },
};
