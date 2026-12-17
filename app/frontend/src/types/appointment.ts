export type AppointmentStatus = 'CONFIRMED' | 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  code: string; // maPhieuDK (VD: DK-2026-0418)
  qrCodeValue: string; // maQRHenKham
  packageCode: string; // maGoi
  packageName: string; // tenGoi
  date: string; // ngayKham (YYYY-MM-DD hoặc DD/MM/YYYY)
  timeSlot: string; // Khung giờ (VD: 09:00 - 10:30)
  startTimeShort: string; // VD: 09:00
  stationId: string; // maTram
  locationName: string; // tenTram
  address: string; // diaChi
  status: AppointmentStatus;
  hoursRemaining: number; // Số giờ còn lại đến giờ hẹn (>= 24 mới được đổi/hủy)
  laKhamMienPhi: boolean;
}
