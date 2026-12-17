export interface ExamShiftInput {
  stationCode: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface ExamShift {
  id: string;
  stationCode: string | null;
  stationName: string | null;
  doctorId: string | null;
  doctorName: string | null;
  date: string;
  startTime: string | null;
  endTime: string | null;
  booked: number;
  editBlockedReason: string | null;
}

export interface ShiftDoctor {
  id: string;
  name: string;
  code: string | null;
}
