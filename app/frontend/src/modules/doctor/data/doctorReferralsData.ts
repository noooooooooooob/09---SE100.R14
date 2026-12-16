import type { DoctorReferral } from "../services/doctorApi";

export const REFERRAL_STATUS_LABELS: Record<DoctorReferral["sendStatus"], string> = {
  PENDING: "Chờ gửi",
  SENT: "Đã gửi",
  ACCEPTED: "Đã tiếp nhận",
  REJECTED: "Bị từ chối",
};

const vietnamDate = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const displayDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeZone: "UTC" });

export function getReferralDaysRemaining(validUntil: string | null, referenceDate = new Date()) {
  if (!validUntil) return null;
  return (Date.parse(validUntil) - Date.parse(vietnamDate.format(referenceDate))) / 86_400_000;
}

export function formatReferralDate(date: string | null) {
  return date ? displayDate.format(new Date(date)) : "Chưa ghi nhận";
}
