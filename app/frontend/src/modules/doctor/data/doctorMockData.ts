import type { DoctorAppointment } from "../types/doctor";

const DEMO_REFERENCE_YEAR = 2026;

export const DOCTOR_WORKPLACE = {
  station: "Trạm Y tế phường Bến Nghé",
};

// Bộ dữ liệu minh họa cho giao diện tác nghiệp bác sĩ. Các lượt trong lịch đều
// thuộc ngày đang xem; thông tin nhận dạng được tạo giả để phục vụ trình diễn.
const APPOINTMENT_SEED = [
  { id: "DK-2026-001", patientId: "BN-001", fullName: "Trần Thị B", cccd: "079000000001", maskedCccd: "079•••••001", maskedPhone: "0791•••521", age: 58, gender: "Nữ", packageName: "Tầm soát tim mạch", time: "07:30", slot: "Sáng", status: "WAITING" },
  { id: "DK-2026-002", patientId: "BN-002", fullName: "Hoàng Văn F", cccd: "079000000002", maskedCccd: "079•••••002", maskedPhone: "0792•••114", age: 62, gender: "Nam", packageName: "Đái tháo đường", time: "07:45", slot: "Sáng", status: "WAITING" },
  { id: "DK-2026-003", patientId: "BN-003", fullName: "Nguyễn Thị D", cccd: "079000000003", maskedCccd: "079•••••003", maskedPhone: "0793•••709", age: 51, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "08:00", slot: "Sáng", status: "WAITING" },
  { id: "DK-2026-004", patientId: "BN-004", fullName: "Phạm Văn H", cccd: "079000000004", maskedCccd: "079•••••004", maskedPhone: "0794•••682", age: 67, gender: "Nam", packageName: "Khám sức khỏe tổng quát", time: "08:15", slot: "Sáng", status: "IN_PROGRESS", queueNumber: 1 },
  { id: "DK-2026-005", patientId: "BN-005", fullName: "Võ Thị G", cccd: "079000000005", maskedCccd: "079•••••005", maskedPhone: "0795•••091", age: 37, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "08:30", slot: "Sáng", status: "WAITING" },
  { id: "DK-2026-006", patientId: "BN-006", fullName: "Bùi Văn K", cccd: "079000000006", maskedCccd: "079•••••006", maskedPhone: "0796•••443", age: 54, gender: "Nam", packageName: "Tầm soát tim mạch", time: "08:45", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-007", patientId: "BN-007", fullName: "Đặng Thị L", cccd: "079000000007", maskedCccd: "079•••••007", maskedPhone: "0797•••268", age: 44, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "09:00", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-008", patientId: "BN-008", fullName: "Huỳnh Văn M", cccd: "079000000008", maskedCccd: "079•••••008", maskedPhone: "0798•••571", age: 60, gender: "Nam", packageName: "Tầm soát tim mạch", time: "09:15", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-009", patientId: "BN-009", fullName: "Phan Thị N", cccd: "079000000009", maskedCccd: "079•••••009", maskedPhone: "0799•••821", age: 70, gender: "Nữ", packageName: "Đái tháo đường", time: "09:30", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-010", patientId: "BN-010", fullName: "Ngô Văn P", cccd: "079000000010", maskedCccd: "079•••••010", maskedPhone: "0790•••385", age: 49, gender: "Nam", packageName: "Khám sức khỏe tổng quát", time: "09:45", slot: "Sáng", status: "WAITING" },
  { id: "DK-2026-011", patientId: "BN-011", fullName: "Đỗ Thị Q", cccd: "079000000011", maskedCccd: "079•••••011", maskedPhone: "0791•••402", age: 56, gender: "Nữ", packageName: "Tầm soát tim mạch", time: "10:00", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-012", patientId: "BN-012", fullName: "Lý Văn R", cccd: "079000000012", maskedCccd: "079•••••012", maskedPhone: "0792•••941", age: 63, gender: "Nam", packageName: "Tầm soát tim mạch", time: "10:15", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-013", patientId: "BN-013", fullName: "Trương Thị S", cccd: "079000000013", maskedCccd: "079•••••013", maskedPhone: "0793•••507", age: 42, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "10:30", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-014", patientId: "BN-014", fullName: "Đinh Văn T", cccd: "079000000014", maskedCccd: "079•••••014", maskedPhone: "0794•••310", age: 52, gender: "Nam", packageName: "Khám sức khỏe tổng quát", time: "10:45", slot: "Sáng", status: "COMPLETED" },
  { id: "DK-2026-015", patientId: "BN-015", fullName: "Hoàng Văn E", cccd: "079000000015", maskedCccd: "079•••••015", maskedPhone: "0795•••021", age: 58, gender: "Nam", packageName: "Đái tháo đường", time: "13:30", slot: "Chiều", status: "WAITING" },
  { id: "DK-2026-016", patientId: "BN-016", fullName: "Nguyễn Văn U", cccd: "079000000016", maskedCccd: "079•••••016", maskedPhone: "0796•••713", age: 52, gender: "Nam", packageName: "Tầm soát tim mạch", time: "14:00", slot: "Chiều", status: "WAITING" },
  { id: "DK-2026-017", patientId: "BN-017", fullName: "Trần Thị V", cccd: "079000000017", maskedCccd: "079•••••017", maskedPhone: "0797•••694", age: 39, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "14:30", slot: "Chiều", status: "COMPLETED" },
  { id: "DK-2026-018", patientId: "BN-018", fullName: "Phạm Văn X", cccd: "079000000018", maskedCccd: "079•••••018", maskedPhone: "0798•••235", age: 61, gender: "Nam", packageName: "Tầm soát tim mạch", time: "15:00", slot: "Chiều", status: "IN_PROGRESS", queueNumber: 2 },
  { id: "DK-2026-019", patientId: "BN-019", fullName: "Đào Thị Y", cccd: "079000000019", maskedCccd: "079•••••019", maskedPhone: "0799•••473", age: 47, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "15:30", slot: "Chiều", status: "WAITING" },
  { id: "DK-2026-020", patientId: "BN-020", fullName: "Đinh Văn Z", cccd: "079000000020", maskedCccd: "079•••••020", maskedPhone: "0790•••847", age: 68, gender: "Nam", packageName: "Đái tháo đường", time: "16:00", slot: "Chiều", status: "COMPLETED" },
  { id: "DK-2026-021", patientId: "BN-021", fullName: "Lâm Thị A", cccd: "079000000021", maskedCccd: "079•••••021", maskedPhone: "0791•••162", age: 45, gender: "Nữ", packageName: "Khám sức khỏe tổng quát", time: "16:30", slot: "Chiều", status: "WAITING" },
] satisfies Array<Omit<DoctorAppointment, "dateOfBirth" | "insuranceStatus">>;

export const MOCK_DOCTOR_APPOINTMENTS: DoctorAppointment[] = APPOINTMENT_SEED.map((appointment) => ({
  ...appointment,
  dateOfBirth: `12/03/${DEMO_REFERENCE_YEAR - appointment.age}`,
  insuranceStatus: "VERIFIED",
}));

export const DOCTOR_SHIFT_SUMMARY = {
  dailyLimit: 50,
  morningCapacity: 25,
  afternoonCapacity: 25,
};
