-- DESTRUCTIVE: drops every table in the public schema, then recreates the ERD.
-- Run the entire script in Supabase SQL Editor only after confirming the target project.
BEGIN;

DO $$
DECLARE
    item RECORD;
BEGIN
    FOR item IN
        SELECT t.tablename
        FROM pg_tables AS t
        WHERE t.schemaname = 'public'
          AND NOT EXISTS (
              SELECT 1
              FROM pg_depend AS d
              WHERE d.classid = 'pg_class'::regclass
                AND d.objid = format('%I.%I', t.schemaname, t.tablename)::regclass
                AND d.deptype = 'e'
          )
    LOOP
        EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', item.tablename);
    END LOOP;
END $$;

CREATE TABLE public."TAIKHOAN" (
    "idTaiKhoan" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "tenDangNhap" VARCHAR(64) NOT NULL UNIQUE,
    "matKhauHash" VARCHAR(100) NOT NULL,
    "trangThai" VARCHAR(30) NOT NULL,
    "vaiTro" VARCHAR(30) NOT NULL
);

CREATE TABLE public."NGUOIDUNG" (
    "idNguoiDung" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "hoTen" VARCHAR(120) NOT NULL,
    "ngaySinh" DATE,
    "gioiTinh" VARCHAR(20),
    "soDienThoai" VARCHAR(20),
    "idTaiKhoan" UUID NOT NULL UNIQUE REFERENCES public."TAIKHOAN" ("idTaiKhoan")
);

CREATE TABLE public."NGUOIDAN" (
    "idNguoiDung" UUID PRIMARY KEY REFERENCES public."NGUOIDUNG" ("idNguoiDung"),
    "cccd" VARCHAR(20) NOT NULL UNIQUE,
    "diaChiThuongTru" TEXT NOT NULL,
    "diaChiTamTru" TEXT,
    "nhomDoiTuong" VARCHAR(100)
);

CREATE TABLE public."BACSI" (
    "idNguoiDung" UUID PRIMARY KEY REFERENCES public."NGUOIDUNG" ("idNguoiDung"),
    "maBacSi" VARCHAR(64) NOT NULL UNIQUE,
    "soChungChi" VARCHAR(100) NOT NULL,
    "chuyenKhoa" VARCHAR(120),
    "trangThaiHanhNghe" VARCHAR(30) NOT NULL
);

CREATE TABLE public."QUANLY" (
    "idNguoiDung" UUID PRIMARY KEY REFERENCES public."NGUOIDUNG" ("idNguoiDung"),
    "maQuanLy" VARCHAR(64) NOT NULL UNIQUE,
    "donViCongTac" VARCHAR(120),
    "phamViQuanLy" VARCHAR(200)
);

CREATE TABLE public."THEBHYT" (
    "maTheBHYT" VARCHAR(64) PRIMARY KEY,
    "ngayHetHan" DATE,
    "trangThaiDoiSoat" VARCHAR(30),
    "mucHuong" NUMERIC(8,2),
    "idNguoiDan" UUID NOT NULL UNIQUE REFERENCES public."NGUOIDAN" ("idNguoiDung")
);

CREATE TABLE public."SOSUCKHOE" (
    "maSo" VARCHAR(64) PRIMARY KEY,
    "ngayKhoiTao" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "nhomMau" VARCHAR(10),
    "ngayCapNhat" TIMESTAMPTZ,
    "idNguoiDan" UUID NOT NULL UNIQUE REFERENCES public."NGUOIDAN" ("idNguoiDung")
);

CREATE TABLE public."THONGTINYTE" (
    "idThongTin" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "loaiThongTin" VARCHAR(40) NOT NULL,
    "noiDung" TEXT NOT NULL,
    "ngayGhiNhan" DATE NOT NULL,
    "maSo" VARCHAR(64) NOT NULL REFERENCES public."SOSUCKHOE" ("maSo")
);

CREATE TABLE public."LICHSUTIEMCHUNG" (
    "idTiemChung" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "tenVacXin" VARCHAR(150) NOT NULL,
    "ngayTiem" DATE NOT NULL,
    "soMui" INTEGER,
    "maSo" VARCHAR(64) NOT NULL REFERENCES public."SOSUCKHOE" ("maSo")
);

CREATE TABLE public."MACHIASHARE" (
    "idMaChiaSe" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "loaiMa" VARCHAR(30) NOT NULL,
    "maToken" TEXT NOT NULL UNIQUE,
    "thoiDiemTao" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "thoiDiemHetHan" TIMESTAMPTZ NOT NULL,
    "trangThai" VARCHAR(30) NOT NULL,
    "maSo" VARCHAR(64) NOT NULL REFERENCES public."SOSUCKHOE" ("maSo")
);

CREATE TABLE public."TRAMYTE" (
    "maTram" VARCHAR(64) PRIMARY KEY,
    "tenTram" VARCHAR(150) NOT NULL,
    "diaChi" TEXT,
    "khuVuc" VARCHAR(120)
);

CREATE TABLE public."GOIKHAM" (
    "maGoi" VARCHAR(64) PRIMARY KEY,
    "tenGoi" VARCHAR(150) NOT NULL,
    "doTuoiApDung" VARCHAR(100),
    "gioiTinhApDung" VARCHAR(30),
    "nhomDoiTuongApDung" VARCHAR(500),
    "chuKy" INTEGER,
    "dinhMucChiTra" NUMERIC(12,2),
    "trangThai" VARCHAR(30) NOT NULL
);

CREATE TABLE public."CHIDINHGOIKHAM" (
    "maChiDinh" VARCHAR(64) PRIMARY KEY,
    "tenChiDinh" VARCHAR(150) NOT NULL,
    "donGia" NUMERIC(12,2) NOT NULL,
    "batBuoc" BOOLEAN NOT NULL DEFAULT FALSE,
    "maGoi" VARCHAR(64) NOT NULL REFERENCES public."GOIKHAM" ("maGoi")
);

CREATE TABLE public."CHITIEUKHAM" (
    "maChiTieu" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "kyApDung" VARCHAR(100) NOT NULL,
    "khuVuc" VARCHAR(120),
    "soLuongToiDa" INTEGER NOT NULL,
    "soLuongDaDat" INTEGER NOT NULL DEFAULT 0,
    "maTram" VARCHAR(64) NOT NULL REFERENCES public."TRAMYTE" ("maTram")
);

CREATE TABLE public."CAKHAM" (
    "idCaKham" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "ngayKham" DATE NOT NULL,
    "gioBatDau" TIME NOT NULL,
    "gioKetThuc" TIME NOT NULL,
    "soLuotDat" INTEGER NOT NULL DEFAULT 0,
    "maTram" VARCHAR(64) NOT NULL REFERENCES public."TRAMYTE" ("maTram"),
    "idBacSi" UUID NOT NULL REFERENCES public."BACSI" ("idNguoiDung")
);

CREATE TABLE public."PHIEUDANGKY" (
    "maPhieuDK" VARCHAR(64) PRIMARY KEY,
    "maQRHenKham" VARCHAR(255) UNIQUE,
    "ngayTao" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "trangThai" VARCHAR(30) NOT NULL,
    "soThuTu" INTEGER,
    "idNguoiDan" UUID NOT NULL REFERENCES public."NGUOIDAN" ("idNguoiDung"),
    "maGoi" VARCHAR(64) NOT NULL REFERENCES public."GOIKHAM" ("maGoi"),
    "idCaKham" UUID NOT NULL REFERENCES public."CAKHAM" ("idCaKham"),
    "maChiTieu" UUID NOT NULL REFERENCES public."CHITIEUKHAM" ("maChiTieu")
);

CREATE TABLE public."PHIEUKHAM" (
    "maPhieuKham" VARCHAR(64) PRIMARY KEY,
    "ngayKham" TIMESTAMPTZ NOT NULL,
    "chanDoanSoBo" TEXT,
    "mucNguyCoDeXuat" INTEGER,
    "mucNguyCoXacNhan" INTEGER,
    "ketLuan" TEXT,
    "trangThai" VARCHAR(30) NOT NULL,
    "maPhieuDK" VARCHAR(64) UNIQUE REFERENCES public."PHIEUDANGKY" ("maPhieuDK"),
    "maSo" VARCHAR(64) REFERENCES public."SOSUCKHOE" ("maSo"),
    "idBacSi" UUID NOT NULL REFERENCES public."BACSI" ("idNguoiDung"),
    "maTram" VARCHAR(64) NOT NULL REFERENCES public."TRAMYTE" ("maTram"),
    "maGoi" VARCHAR(64) NOT NULL REFERENCES public."GOIKHAM" ("maGoi")
);

CREATE TABLE public."SINHHIEU" (
    "maPhieuKham" VARCHAR(64) PRIMARY KEY REFERENCES public."PHIEUKHAM" ("maPhieuKham"),
    "chieuCao" NUMERIC(6,2),
    "canNang" NUMERIC(6,2),
    "vongBungCm" NUMERIC(6,2),
    "huyetApTamThu" INTEGER,
    "huyetApTamTruong" INTEGER,
    "nhipTim" INTEGER,
    "nhietDo" NUMERIC(4,1),
    "bmi" NUMERIC(5,2)
);

CREATE TABLE public."KETQUACANLAMSANG" (
    "idKetQua" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "tenXetNghiem" VARCHAR(150) NOT NULL,
    "giaTri" TEXT,
    "donVi" VARCHAR(50),
    "thoiDiem" TIMESTAMPTZ NOT NULL,
    "maPhieuKham" VARCHAR(64) NOT NULL REFERENCES public."PHIEUKHAM" ("maPhieuKham")
);

CREATE TABLE public."CANHBAO" (
    "idCanhBao" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "loaiCanhBao" VARCHAR(100) NOT NULL,
    "thongDiep" TEXT NOT NULL,
    "mucNguyCoGoiY" INTEGER,
    "ngayTao" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "maPhieuKham" VARCHAR(64) NOT NULL REFERENCES public."PHIEUKHAM" ("maPhieuKham")
);

CREATE TABLE public."DONTHUOC" (
    "maDonThuoc" VARCHAR(64) PRIMARY KEY,
    "ngayKe" DATE NOT NULL,
    "loaiDon" VARCHAR(100),
    "trangThai" VARCHAR(30) NOT NULL,
    "maPhieuKham" VARCHAR(64) NOT NULL UNIQUE REFERENCES public."PHIEUKHAM" ("maPhieuKham")
);

CREATE TABLE public."THUOCBHYT" (
    "maThuoc" VARCHAR(64) PRIMARY KEY,
    "tenThuoc" VARCHAR(150) NOT NULL,
    "donViTinh" VARCHAR(50) NOT NULL,
    "duocPhepKe" BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE public."CHITIETDONTHUOC" (
    "maDonThuoc" VARCHAR(64) NOT NULL REFERENCES public."DONTHUOC" ("maDonThuoc"),
    "maThuoc" VARCHAR(64) NOT NULL REFERENCES public."THUOCBHYT" ("maThuoc"),
    "soLuong" INTEGER NOT NULL,
    "lieuDung" VARCHAR(150),
    "cachDung" TEXT,
    "soNgay" INTEGER,
    PRIMARY KEY ("maDonThuoc", "maThuoc")
);

CREATE TABLE public."HOSOCHUYENTUYEN" (
    "maChuyenTuyen" VARCHAR(64) PRIMARY KEY,
    "lyDo" TEXT NOT NULL,
    "tomTatBenhSu" TEXT,
    "ngayLap" DATE NOT NULL,
    "ngayHetHieuLuc" DATE,
    "trangThaiGui" VARCHAR(30) NOT NULL,
    "maPhieuKham" VARCHAR(64) NOT NULL UNIQUE REFERENCES public."PHIEUKHAM" ("maPhieuKham")
);

CREATE TABLE public."LICHTAIKHAM" (
    "idTaiKham" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "ngayTaiKham" DATE NOT NULL,
    "loiDan" TEXT,
    "trangThai" VARCHAR(30) NOT NULL,
    "maPhieuKham" VARCHAR(64) NOT NULL REFERENCES public."PHIEUKHAM" ("maPhieuKham")
);

CREATE TABLE public."DOTGIAMDINH" (
    "maDot" VARCHAR(64) PRIMARY KEY,
    "kyGiamDinh" VARCHAR(100) NOT NULL,
    "ngayBatDau" DATE NOT NULL,
    "ngayKetThuc" DATE NOT NULL,
    "trangThai" VARCHAR(30) NOT NULL,
    "idQuanLy" UUID NOT NULL REFERENCES public."QUANLY" ("idNguoiDung")
);

CREATE TABLE public."QUYETTOAN" (
    "maQuyetToan" VARCHAR(64) PRIMARY KEY,
    "tongKinhPhi" NUMERIC(14,2) NOT NULL,
    "phanBHYT" NUMERIC(14,2) NOT NULL,
    "phanNganSach" NUMERIC(14,2) NOT NULL,
    "trangThai" VARCHAR(30) NOT NULL,
    "maDot" VARCHAR(64) NOT NULL UNIQUE REFERENCES public."DOTGIAMDINH" ("maDot")
);

CREATE TABLE public."KETQUAGIAMDINH" (
    "maKetQua" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "biGanCo" BOOLEAN NOT NULL DEFAULT FALSE,
    "lyDoGanCo" TEXT,
    "ketQua" VARCHAR(100) NOT NULL,
    "lyDoXuatToan" TEXT,
    "maDot" VARCHAR(64) NOT NULL REFERENCES public."DOTGIAMDINH" ("maDot"),
    "maPhieuKham" VARCHAR(64) NOT NULL UNIQUE REFERENCES public."PHIEUKHAM" ("maPhieuKham"),
    "maQuyetToan" VARCHAR(64) REFERENCES public."QUYETTOAN" ("maQuyetToan")
);

CREATE TABLE public."BAOCAOTHONGKE" (
    "maBaoCao" VARCHAR(64) PRIMARY KEY,
    "loaiBaoCao" VARCHAR(100) NOT NULL,
    "kyBaoCao" VARCHAR(100) NOT NULL,
    "ngayLap" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "idQuanLy" UUID NOT NULL REFERENCES public."QUANLY" ("idNguoiDung")
);

COMMIT;
