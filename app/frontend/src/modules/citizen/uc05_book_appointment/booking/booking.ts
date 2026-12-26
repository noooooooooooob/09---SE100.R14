export interface AppointmentOptions {
  clinics: { id: string; name: string; address: string | null; area: string | null }[];
  shifts: { id: string; clinicId: string; date: string; startTime: string; endTime: string; doctorId: string | null; doctorName: string | null; remainingSeats: number; laKhamMienPhi: boolean }[];
}
