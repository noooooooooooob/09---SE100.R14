export interface DoctorExamRecord {
  id: string;
  date: string;
  patient: {
    fullName: string;
    gender: "Nam" | "Nữ";
    age: number;
    maskedCccd: string;
  };
  packageName: string;
  doctorName: string;
  riskLevel: 1 | 2 | 3 | 4;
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

