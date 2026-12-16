import { ClipboardList, FileText, UserRound } from "lucide-react";
import type { DoctorAppointment } from "../types/doctor";
import "./DoctorExamPatientBar.css";

interface DoctorExamPatientBarProps {
  appointment: DoctorAppointment;
  onViewHealthRecord: () => void;
}

export default function DoctorExamPatientBar({ appointment, onViewHealthRecord }: DoctorExamPatientBarProps) {
  const patientDetails = [
    appointment.gender,
    appointment.age == null ? null : `${appointment.age} tuổi`,
    appointment.maskedCccd && `CCCD ${appointment.maskedCccd}`,
  ].filter(Boolean).join(" · ");

  return (
    <section className="doctor-exam-patient-bar" aria-label="Người dân đang khám">
      <span className="doctor-exam-patient-avatar"><UserRound size={22} aria-hidden="true" /></span>
      <div className="doctor-exam-patient-copy">
        <strong>{appointment.fullName}</strong>
        {patientDetails && <span>{patientDetails}</span>}
      </div>
      <span className="doctor-exam-patient-package"><ClipboardList size={16} aria-hidden="true" />{appointment.packageName}</span>
      <button className="doctor-exam-record-link" type="button" onClick={onViewHealthRecord}>
        <FileText size={15} aria-hidden="true" /> Sổ sức khỏe
      </button>
    </section>
  );
}
