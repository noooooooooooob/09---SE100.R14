export const DOCTOR_VITALS_LAB_ITEMS = [
  { id: "fasting-glucose", label: "Đường huyết lúc đói", unit: "mmol/L" },
  { id: "total-cholesterol", label: "Cholesterol toàn phần", unit: "mmol/L" },
  { id: "ecg", label: "Điện tim (ECG)", unit: "Kết quả" },
] as const;

export function createEmptyDoctorVitalsDraft() {
  return {
    heightCm: "",
    weightKg: "",
    waistCm: "",
    systolic: "",
    diastolic: "",
    pulse: "",
    temperatureC: "",
    labResults: Object.fromEntries(DOCTOR_VITALS_LAB_ITEMS.map(({ id }) => [id, ""])),
  };
}
