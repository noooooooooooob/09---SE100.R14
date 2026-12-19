/** Khớp ScheduleCoordinationResponse ở backend. */
export interface ScheduleSummary {
  doctorsOnDuty: number;
  booked: number;
  available: number;
  fullDoctors: number;
}

/** Một cột khung giờ. key dạng "07:30-09:00", label dạng "07h30–09h00". */
export interface ScheduleSlot {
  key: string;
  label: string;
}

export interface ShiftLoad {
  shiftId: string;
  canReceive: boolean;
  slotKey: string;
  slotLabel: string;
  stationCode: string;
  booked: number;
}

export interface DoctorLoad {
  doctorId: string;
  doctorName: string;
  doctorCode: string | null;
  stationName: string | null;
  limit: number;
  total: number;
  full: boolean;
  shifts: ShiftLoad[];
}

export interface ScheduleOverview {
  date: string; // yyyy-MM-dd
  maxPerDoctor: number;
  summary: ScheduleSummary;
  slots: ScheduleSlot[];
  doctors: DoctorLoad[];
}

/** Khớp AdjustDailyLimitRequest. */
export interface AdjustLimitPayload {
  doctorId: string;
  date: string;
  limit: number;
}

/** Khớp TransferAppointmentsRequest. */
export interface TransferPayload {
  fromShiftId: string;
  toShiftId: string;
  count: number;
}
