export interface HealthRecord {
  recordCode: string | null;
  bloodType: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  demographics: { fullName: string; dateOfBirth: string | null; gender: string | null; maskedCccd: string | null; phoneNumber: string | null; targetGroup: string | null };
  medicalNotes: { type: string | null; content: string | null; recordedAt: string | null }[];
  immunizations: { vaccineName: string | null; vaccinatedAt: string | null; dose: number | null }[];
  exams: {
    code: string; examinedAt: string | null; preliminaryDiagnosis: string | null; confirmedRiskLevel: number | null; conclusion: string | null; status: string | null; advice?: string | null;
    vitals: { heightCm: number | null; weightKg: number | null; waistCm: number | null; systolic: number | null; diastolic: number | null; heartRate: number | null; temperatureC: number | null; bmi: number | null } | null;
    labResults: { name: string | null; value: string | null; unit: string | null; recordedAt: string | null }[];
    alerts: { type: string | null; message: string | null; suggestedRisk: number | null; createdAt: string | null }[];
    prescriptions: { code: string; prescribedAt: string | null; advice: string | null; status: string | null; medicines: { code: string; name: string | null; unit: string | null; quantity: number | null; dosage: string | null; instruction: string | null; days: number | null }[] }[];
    followUps: { date: string | null; advice: string | null; status: string | null }[];
  }[];
}

export const displayDate = (value: string | null) => value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value)) : "Chưa có dữ liệu";
