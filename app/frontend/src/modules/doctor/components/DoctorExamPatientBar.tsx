import { AlertTriangle, ClipboardList, FileText, HeartPulse, UserRound } from "lucide-react";
import { DOCTOR_HEALTH_RECORD_DEMO } from "../data/doctorHealthMockData";
import type { DoctorAppointment } from "../types/doctor";
import "./DoctorExamPatientBar.css";

interface DoctorExamPatientBarProps {
  appointment: DoctorAppointment;
  onViewHealthRecord: () => void;
}

export default function DoctorExamPatientBar({ appointment, onViewHealthRecord }: DoctorExamPatientBarProps) {
  const primaryAllergy = DOCTOR_HEALTH_RECORD_DEMO.allergies[0];
  const primaryCondition = DOCTOR_HEALTH_RECORD_DEMO.chronicConditions[0];

  return (
    <section className="doctor-exam-patient-bar" aria-label="Người dân đang khám">
      <span className="doctor-exam-patient-avatar"><UserRound size={22} aria-hidden="true" /></span>
      <div className="doctor-exam-patient-copy">
        <strong>{appointment.fullName}</strong>
        <span>{appointment.gender} · {appointment.age} tuổi · CCCD {appointment.maskedCccd}</span>
      </div>
      <span className="doctor-exam-patient-package"><ClipboardList size={16} aria-hidden="true" />{appointment.packageName}</span>
      <div className="doctor-exam-patient-alerts">
        {primaryAllergy && <span className="is-allergy"><AlertTriangle size={14} aria-hidden="true" />Dị ứng: {primaryAllergy.substance}</span>}
        {primaryCondition && <span className="is-condition"><HeartPulse size={14} aria-hidden="true" />{primaryCondition.name}</span>}
      </div>
      <button className="doctor-exam-record-link" type="button" onClick={onViewHealthRecord}>
        <FileText size={15} aria-hidden="true" /> Sổ sức khỏe
      </button>
    </section>
  );
}
