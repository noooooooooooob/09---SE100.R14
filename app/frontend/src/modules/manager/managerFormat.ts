export function fmt(value?:string|null) {
  if (!value) return "Chưa ghi";
  const normalized = value.replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d(?:\.\d+)?)([+-]\d\d)$/, "$1T$2$3:00");
  return new Date(normalized).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit",
    ...(value.length>10?{hour:"2-digit",minute:"2-digit"}:{})});
}
export const money = (value?:number|null) => value==null?"Chưa có":value.toLocaleString("vi-VN")+" đ";
export const label = (status?:string|null) => ({
  DA_LEN_LICH:"Đã lên lịch", DA_GUI:"Đã gửi", DA_TIEP_NHAN:"Đã tiếp nhận", DA_KHAM:"Đã khám",
  HOP_LE:"Hợp lệ", XUAT_TOAN:"Xuất toán", CHO_XU_LY:"Chờ xử lý", CHO_DUYET:"Chờ duyệt",
  DA_GIAM_DINH:"Đã giám định", DANG_GIAM_DINH:"Đang giám định", TU_CHOI:"Từ chối",
  DA_DUYET_CHO_GUI:"Đã duyệt",DA_DUYET:"Đã duyệt", CHO_GUI:"Chờ gửi", LOI:"Gửi lỗi",
  TIEP_NHAN:"Đã tiếp nhận",DA_KE:"Đã kê",DA_CAP:"Đã cấp thuốc", DA_PHAT:"Đã phát thuốc",
  CHO_CAP:"Chờ cấp", DA_HUY:"Đã hủy",DA_CAP_THUOC:"Đã cấp thuốc"
} as Record<string,string>)[status ?? ""] ?? (status || "Chưa ghi");

export function download(name:string,content:string,mime="application/json") {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([content],{type:mime}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

function quote(value:unknown) {
  const s=String(value??"");
  return '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"','""') + '"';
}

export function reportCsv(rows:unknown[][]) {
  return "\uFEFF"+rows.map(row=>row.map(quote).join(",")).join("\r\n");
}
