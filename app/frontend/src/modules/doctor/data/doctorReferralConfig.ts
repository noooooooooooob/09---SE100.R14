import type { DoctorReferralDraft } from "../types/doctor";

export const DOCTOR_REFERRAL_VALIDITY_WORKING_DAYS = 10;

export interface ReferralHospitalOption {
  name: string;
  specialty: string;
}

export const DOCTOR_REFERRAL_HOSPITALS: ReferralHospitalOption[] = [
  { name: "Bệnh viện Chợ Rẫy", specialty: "Đa khoa tuyến cuối" },
  { name: "Bệnh viện Đại học Y Dược TP.HCM", specialty: "Đa khoa tuyến trên" },
  { name: "Bệnh viện Nhân dân 115", specialty: "Đa khoa · Thần kinh · Tim mạch" },
  { name: "Bệnh viện Nhân dân Gia Định", specialty: "Đa khoa hạng I" },
  { name: "Bệnh viện Nguyễn Tri Phương", specialty: "Đa khoa hạng I" },
  { name: "Bệnh viện Bình Dân", specialty: "Ngoại khoa · Tiết niệu" },
  { name: "Bệnh viện Trưng Vương", specialty: "Đa khoa · Hồi sức cấp cứu" },
  { name: "Bệnh viện Đa khoa Khu vực Thủ Đức", specialty: "Đa khoa khu vực" },
  { name: "Bệnh viện Từ Dũ", specialty: "Sản phụ khoa" },
  { name: "Bệnh viện Nhi Đồng 1", specialty: "Nhi khoa" },
  { name: "Bệnh viện Nhi Đồng 2", specialty: "Nhi khoa" },
  { name: "Bệnh viện Ung Bướu TP.HCM", specialty: "Ung bướu" },
  { name: "Bệnh viện Bệnh Nhiệt Đới TP.HCM", specialty: "Truyền nhiễm" },
  { name: "Bệnh viện Phạm Ngọc Thạch", specialty: "Phổi · Hô hấp" },
  { name: "Bệnh viện Tim Tâm Đức", specialty: "Tim mạch" },
];

export function createEmptyDoctorReferralDraft(): DoctorReferralDraft {
  return {
    receivingFacility: "",
    referralReason: "",
    medicalHistory: "",
    clinicalProgress: "",
  };
}
