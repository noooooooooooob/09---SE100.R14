import type { DoctorPrescriptionDraft } from "../types/doctor";

export interface DoctorMedicineOption {
  maThuoc: string;
  tenThuoc: string;
  donViTinh: string;
  duocPhepKe: boolean;
}

export const DOCTOR_PRESCRIPTION_CATALOG: DoctorMedicineOption[] = [
  { maThuoc: "TH-001", tenThuoc: "Amlodipine 5 mg", donViTinh: "Viên", duocPhepKe: true },
  { maThuoc: "TH-002", tenThuoc: "Metformin 500 mg", donViTinh: "Viên", duocPhepKe: true },
  { maThuoc: "TH-003", tenThuoc: "Atorvastatin 10 mg", donViTinh: "Viên", duocPhepKe: true },
];

export const DOCTOR_PRESCRIPTION_CODE = "DT-2026-00124";

export function createEmptyDoctorPrescriptionDraft(): DoctorPrescriptionDraft {
  return { items: [], instructions: "" };
}
