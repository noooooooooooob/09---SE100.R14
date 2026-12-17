import { useEffect, useState } from "react";
import { Activity, HeartPulse, Pill, Syringe } from "lucide-react";
import axios from "axios";
import axiosClient from "../../../../services/api/axiosClient";
import type { HealthRecord } from "../health-record/healthRecord";
import { displayDate } from "../health-record/healthRecord";
import ExportHealthRecordPdfButton from "../../uc09_export_health_record_pdf/components/ExportHealthRecordPdfButton";
import "../health-record/HealthRecord.css";

const ALERT_TYPE_LABELS: Record<string, string> = {
  UC27_BMI: "Chỉ số BMI",
  UC27_SYSTOLIC: "Huyết áp tâm thu",
  UC27_DIASTOLIC: "Huyết áp tâm trương",
  UC27_WAIST_CM: "Vòng bụng",
  UC27_FASTING_GLUCOSE: "Đường huyết lúc đói",
};

function displayAlertType(type: string | null) {
  if (!type) return "Cảnh báo";
  return ALERT_TYPE_LABELS[type] ?? (/^UC_?\d+_/i.test(type) ? "Cảnh báo sức khỏe" : type);
}

function Trend({ title, values, color, unit }: { title: string; values: number[]; color: string; unit: string }) {
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const points = values.map((value, index) => `${24 + index * (252 / Math.max(1, values.length - 1))},${max === min ? 55 : 90 - ((value - min) / (max - min)) * 70}`).join(" ");
  return <article className="health-trend"><h3>{title}</h3>{values.length < 2 ? <p>Chưa đủ dữ liệu để vẽ diễn tiến.</p> : <><svg viewBox="0 0 300 120" role="img" aria-label={`${title} theo các lần khám`}><line x1="20" y1="100" x2="280" y2="100" stroke="#dfe8f4"/><polyline points={points} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>{values.map((value, index) => <circle key={`${index}-${value}`} cx={24 + index * (252 / Math.max(1, values.length - 1))} cy={max === min ? 55 : 90 - ((value - min) / (max - min)) * 70} r="4" fill={color}/>)}</svg><p>{values.map(value => `${value}${unit}`).join(" → ")}</p></>}</article>;
}

export default function CitizenHealthRecordPage() {
  const [record, setRecord] = useState<HealthRecord | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    axiosClient.get<HealthRecord>("/api/v1/citizen/health-record", { signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setRecord(response.data); })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(axios.isAxiosError(cause) ? cause.response?.data?.message || "Không tải được Sổ sức khỏe." : "Không tải được Sổ sức khỏe."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  if (loading) return <section className="health-state" role="status">Đang tải Sổ sức khỏe…</section>;
  if (error || !record) return <section className="health-state health-error" role="alert"><h1>Chưa tải được Sổ sức khỏe</h1><p>{error}</p><button onClick={() => setAttempt(value => value + 1)} type="button">Thử lại</button></section>;
  const exams = [...record.exams].sort((a, b) => (a.examinedAt ?? "").localeCompare(b.examinedAt ?? ""));
  const bmi = exams.map(item => item.vitals?.bmi).filter((value): value is number => value !== null && value !== undefined).map(Number);
  const systolic = exams.map(item => item.vitals?.systolic).filter((value): value is number => value !== null && value !== undefined);
  const glucose = exams.flatMap(item => item.labResults.filter(lab => /đường huyết|glucose/i.test(lab.name ?? "")).map(lab => Number(lab.value))).filter(Number.isFinite);
  const gender = ({ NAM: "Nam", NU: "Nữ", KHAC: "Khác" } as Record<string, string>)[record.demographics.gender ?? ""] ?? "Chưa có dữ liệu";
  return <section className="health-record-page" aria-labelledby="health-record-title">
    <header className="health-record-heading"><div><h1 id="health-record-title">Sổ sức khỏe điện tử</h1><p>Hồ sơ sức khỏe theo vòng đời của bạn. Chỉ bạn mới xem được nội dung này.</p></div><ExportHealthRecordPdfButton /></header>
    <section className="health-record-card health-demographics"><div className="health-card-title"><HeartPulse/><h2>Thông tin hồ sơ</h2></div><dl><div><dt>Họ và tên</dt><dd>{record.demographics.fullName}</dd></div><div><dt>Ngày sinh</dt><dd>{displayDate(record.demographics.dateOfBirth)}</dd></div><div><dt>Giới tính</dt><dd>{gender}</dd></div><div><dt>CCCD</dt><dd>{record.demographics.maskedCccd ?? "Chưa có dữ liệu"}</dd></div><div><dt>Số điện thoại</dt><dd>{record.demographics.phoneNumber ?? "Chưa có dữ liệu"}</dd></div><div><dt>Nhóm máu</dt><dd>{record.bloodType ?? "Chưa cập nhật"}</dd></div><div><dt>Mã Sổ sức khỏe</dt><dd>{record.recordCode ?? "Chưa khởi tạo"}</dd></div><div><dt>Cập nhật gần nhất</dt><dd>{displayDate(record.updatedAt)}</dd></div></dl></section>
    <section className="health-record-card"><div className="health-card-title"><Activity/><h2>Diễn tiến chỉ số</h2></div><div className="health-trend-grid"><Trend title="BMI" values={bmi} color="#2463eb" unit=""/><Trend title="Huyết áp tâm thu" values={systolic} color="#0b9b81" unit=" mmHg"/><Trend title="Đường huyết" values={glucose} color="#d58a00" unit=""/></div></section>
    <div className="health-record-grid"><section className="health-record-card"><div className="health-card-title"><HeartPulse/><h2>Tiền sử, dị ứng và bệnh mạn tính</h2></div>{record.medicalNotes.length ? <ul className="health-list">{record.medicalNotes.map((note,index)=><li key={`${note.type}-${index}`}><div><strong>{note.type || "Thông tin y tế"}</strong><p>{note.content || "Chưa có nội dung"}</p></div><time>{displayDate(note.recordedAt)}</time></li>)}</ul> : <p className="health-empty">Chưa có thông tin tiền sử được ghi nhận.</p>}</section>
      <section className="health-record-card"><div className="health-card-title"><Syringe/><h2>Lịch sử tiêm chủng</h2></div>{record.immunizations.length ? <ul className="health-list">{record.immunizations.map((item,index)=><li key={`${item.vaccineName}-${index}`}><div><strong>{item.vaccineName || "Vắc xin"}</strong><p>Mũi {item.dose ?? "—"}</p></div><time>{displayDate(item.vaccinatedAt)}</time></li>)}</ul> : <p className="health-empty">Chưa có lịch sử tiêm chủng.</p>}</section></div>
    <section className="health-record-card"><div className="health-card-title"><Activity/><h2>Lịch sử khám và điều trị</h2></div>{exams.length ? <div className="health-timeline">{[...exams].reverse().map(exam=><details className="health-exam" key={exam.code}><summary><span><strong>{displayDate(exam.examinedAt)}</strong><small>Mã phiếu: {exam.code}</small></span><span>{exam.confirmedRiskLevel ? `Mức nguy cơ ${exam.confirmedRiskLevel}` : "Chưa phân loại nguy cơ"}</span></summary><div className="health-exam-content"><p><b>Chẩn đoán sơ bộ:</b> {exam.preliminaryDiagnosis || "Chưa có"}</p><p><b>Kết luận:</b> {exam.conclusion || "Chưa có"}</p>{exam.vitals && <p><b>Sinh hiệu:</b> Cao {exam.vitals.heightCm ?? "—"} cm, nặng {exam.vitals.weightKg ?? "—"} kg, BMI {exam.vitals.bmi ?? "—"}, huyết áp {exam.vitals.systolic ?? "—"}/{exam.vitals.diastolic ?? "—"}, nhịp tim {exam.vitals.heartRate ?? "—"}, nhiệt độ {exam.vitals.temperatureC ?? "—"}°C.</p>}{exam.alerts.map((alert,index)=><p className="health-alert" key={index}><b>{displayAlertType(alert.type)}:</b> {alert.message}</p>)}{exam.labResults.length>0&&<><h3>Kết quả cận lâm sàng</h3><ul>{exam.labResults.map((item,index)=><li key={index}>{item.name}: {item.value} {item.unit}</li>)}</ul></>}{exam.prescriptions.map(rx=><div className="health-prescription" key={rx.code}><h3><Pill size={16}/> Đơn thuốc {rx.code} · {displayDate(rx.prescribedAt)}</h3><p>{rx.advice || "Không có lời dặn"}</p><ul>{rx.medicines.map(medicine=><li key={medicine.code}>{medicine.name} — {medicine.dosage || "Liều dùng chưa cập nhật"}; {medicine.instruction || ""} {medicine.days ? `${medicine.days} ngày` : ""}</li>)}</ul></div>)}{exam.followUps.map((follow,index)=><p key={index}><b>Tái khám:</b> {displayDate(follow.date)} — {follow.advice || follow.status}</p>)}</div></details>)}</div> : <p className="health-empty">Chưa có dữ liệu khám. Hồ sơ sẽ cập nhật sau khi cơ sở y tế ghi nhận lượt khám.</p>}</section>
    <p className="health-record-note">Thông tin trong sổ phản ánh dữ liệu đã được cơ sở y tế ghi nhận; kết quả và cảnh báo không thay thế tư vấn của bác sĩ.</p>
  </section>;
}
