export interface CitizenProfile {
  age: number | null;
  gender: string | null;
  targetGroup: string | null;
  missingFields: string[];
}
export interface PackageSummary {
  code: string;
  name: string;
  ageRange: string | null;
  gender: string;
  targetGroups: string[];
  cycleMonths: number | null;
  coverageLimit: number | null;
  serviceCount: number;
  servicePreview: string[];
  cycleAvailable: boolean;
  bookingPending: boolean;
  nextAvailableDate: string | null;
  monthsRemaining: number;
  daysRemaining: number;
}
export interface Catalog {
  profile: CitizenProfile;
  packages: PackageSummary[];
}
export const TARGET_GROUPS = [
  "Người có công với cách mạng",
  "Hộ nghèo/cận nghèo",
  "Trẻ em dưới 6 tuổi",
  "Người cao tuổi (từ 60 tuổi trở lên)",
  "Người khuyết tật",
  "Đối tượng bảo trợ xã hội",
  "Người dân thông thường",
] as const;
export interface PackageDetail {
  packageInfo: PackageSummary;
  profile: CitizenProfile;
  services: { code: string; name: string; price: number | null; mandatory: boolean | null }[];
}
export const genderLabel = (value: string | null) =>
  ({ NAM: "Nam", NU: "Nữ", KHAC: "Khác", ALL: "Mọi giới tính", NAM_NU: "Nam và nữ" })[value ?? ""] ?? "Chưa cập nhật";
export const money = (amount: number | null) => amount === null
  ? "Chưa công bố"
  : new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(amount);
export function cycleLabel(months: number | null) {
  if (!months || months < 0) return "Chưa công bố chu kỳ";
  if (months === 12) return "1 lần / năm";
  return months % 12 === 0 ? `1 lần / ${months / 12} năm` : `1 lần / ${months} tháng`;
}
export function cycleWaitLabel(item: Pick<PackageSummary, "nextAvailableDate" | "monthsRemaining" | "daysRemaining">) {
  if (!item.nextAvailableDate) return "";
  const date = new Date(`${item.nextAvailableDate}T00:00:00`);
  const dateLabel = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
  const remaining = item.monthsRemaining > 0
    ? `${item.monthsRemaining} tháng${item.daysRemaining > 0 ? ` ${item.daysRemaining} ngày` : ""}`
    : `${item.daysRemaining} ngày`;
  return `Có thể đăng ký lại từ ${dateLabel} (còn ${remaining})`;
}
export const ageLabel = (value: string | null) => value?.trim() || "Mọi độ tuổi";
export function profileLabel(profile: CitizenProfile) {
  return [profile.gender ? genderLabel(profile.gender) : null,
    profile.age !== null ? `${profile.age} tuổi` : null, profile.targetGroup].filter(Boolean).join(" · ") || "Hồ sơ chưa có thông tin phân loại";
}
export function searchText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
}
export function filterPackages(packages: PackageSummary[], filters: URLSearchParams) {
  const query = searchText(filters.get("q") ?? "");
  const selectedGroup = searchText(filters.get("group") ?? "");
  return packages.filter(item =>
    (!query || searchText([item.name, item.code, ...item.servicePreview].join(" ")).includes(query)) &&
    (!filters.get("age") || !item.ageRange || ageLabel(item.ageRange) === filters.get("age")) &&
    (!filters.get("gender") || item.gender === "ALL" || item.gender === filters.get("gender") ||
      (item.gender === "NAM_NU" && ["NAM", "NU"].includes(filters.get("gender")!))) &&
    (!selectedGroup || item.targetGroups.length === 0 || item.targetGroups.some(group => searchText(group) === selectedGroup)));
}
