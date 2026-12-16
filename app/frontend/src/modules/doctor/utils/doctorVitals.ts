import type { DoctorVitalsDraft } from "../types/doctor";

export function parsePositiveNumber(value: string): number | null {
  if (!value.trim()) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function calculateBmi(draft: DoctorVitalsDraft): number | null {
  const heightCm = parsePositiveNumber(draft.heightCm);
  const weightKg = parsePositiveNumber(draft.weightKg);
  if (!heightCm || !weightKg) return null;

  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}
