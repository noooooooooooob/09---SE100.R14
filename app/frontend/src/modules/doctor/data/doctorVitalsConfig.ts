import type { DoctorLabResult, DoctorVitalsDraft } from "../types/doctor";

export function createEmptyDoctorVitalsDraft(): DoctorVitalsDraft {
  return {
    heightCm: "",
    weightKg: "",
    waistCm: "",
    systolic: "",
    diastolic: "",
    pulse: "",
    temperatureC: "",
    indicationResults: {},
  };
}

export function labResultValue({ value, unit }: DoctorLabResult) {
  return value ? [value, unit === "Kết quả" ? null : unit].filter(Boolean).join(" ") : "—";
}

export function indicationErrorKey(id: string, field: string) {
  return "lab-" + id + "/" + field;
}
