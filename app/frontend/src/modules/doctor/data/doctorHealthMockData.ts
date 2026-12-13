import type { DoctorHealthVisit } from "../types/doctor";

// Dữ liệu giả lập để trình bày các mục Sổ sức khỏe trên giao diện bác sĩ.
export const DOCTOR_HEALTH_RECORD_DEMO = {
  bloodType: "O+",
  address: "Phường Bến Nghé, TP. Hồ Chí Minh",
  insuranceNumber: "DN4 79••••••••",
  priorityGroup: "Không",
  chronicConditions: [
    { name: "Tăng huyết áp", diagnosedAt: "2021", status: "Đang theo dõi", facility: "Theo dõi tại trạm" },
    { name: "Rối loạn mỡ máu", diagnosedAt: "2023", status: "Theo dõi", facility: "Chưa cập nhật" },
  ],
  allergies: [
    { substance: "Penicillin", reaction: "Phát ban, khó thở", severity: "Nặng", recordedAt: "05/2019" },
    { substance: "Hải sản", reaction: "Ngứa, nổi mề đay", severity: "Nhẹ", recordedAt: "2015" },
  ],
  vaccinations: [
    { vaccine: "Uốn ván", dose: "Mũi 1", date: "10/2025", facility: "Trạm Y tế phường Bến Nghé" },
    { vaccine: "Uốn ván", dose: "Nhắc lại", date: "03/2022", facility: "Trạm Y tế phường Bến Nghé" },
  ],
} as const;

export const DOCTOR_HEALTH_VISITS_DEMO: DoctorHealthVisit[] = [
  {
    id: "HS-2026-0315",
    date: "15/03/2026",
    packageName: "Tầm soát tim mạch · 50+",
    doctorName: "Trần B",
    riskLevel: 2,
    vitals: { bloodPressure: "135/85 mmHg", pulse: 78, temperature: 36.7, bmi: 24.1 },
    testResults: [
      { name: "Đường huyết", value: "5.6 mmol/L" },
      { name: "Cholesterol", value: "5.8 mmol/L" },
    ],
    conclusion: "Tăng huyết áp độ 1, tiếp tục theo dõi",
    advice: "Giảm muối, tập thể dục 30 phút mỗi ngày.",
    prescriptions: [{ name: "Amlodipine 5 mg", directions: "1 viên/ngày", duration: "30 ngày" }],
  },
  {
    id: "HS-2022-1010",
    date: "10/10/2022",
    packageName: "Tầm soát tim mạch · 50+",
    doctorName: "Trần B",
    riskLevel: 1,
    vitals: { bloodPressure: "128/82 mmHg", pulse: 74, temperature: 36.6, bmi: 23.8 },
    testResults: [{ name: "Đường huyết", value: "5.2 mmol/L" }],
    conclusion: "Chưa ghi nhận bất thường cần xử trí ngay.",
    advice: "Duy trì vận động và tái khám định kỳ.",
    prescriptions: [],
  },
  {
    id: "HS-2012-0909",
    date: "09/09/2012",
    packageName: "Sàng lọc định kỳ",
    doctorName: "Lê C",
    riskLevel: 2,
    vitals: { bloodPressure: "130/84 mmHg", pulse: 76, temperature: 36.5, bmi: 23.2 },
    testResults: [],
    conclusion: "Theo dõi huyết áp định kỳ.",
    advice: "Tái khám theo lịch hẹn.",
    prescriptions: [],
  },
];
