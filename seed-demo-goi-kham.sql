-- Du lieu mau de thu man Gói khám sang lọc.
-- Khong phai danh muc/don gia chinh thuc; can xoa hoac thay bang du lieu tram y te khi nghiem thu.
-- Ba goi nay phu hop ho so demo Nam, 20 tuoi; NULL gioi tinh/nhom doi tuong = khong gioi han.
-- Can migration them GOIKHAM.nhomDoiTuongApDung da duoc ap dung truoc khi chay.

BEGIN;

INSERT INTO public."GOIKHAM"
    ("maGoi", "tenGoi", "doTuoiApDung", "gioiTinhApDung", "nhomDoiTuongApDung",
     "chuKy", "dinhMucChiTra", "trangThai")
VALUES
    ('DEMO_GK_TQ_18_29', 'Gói khám sức khỏe tổng quát', '18-29', NULL, NULL, 12, 220000, 'DANG_AP_DUNG'),
    ('DEMO_GK_TIM_MACH_18_PLUS', 'Tầm soát tim mạch', '18+', NULL, NULL, 12, 170000, 'DANG_AP_DUNG'),
    ('DEMO_GK_DUONG_HUYET_18_PLUS', 'Sàng lọc đường huyết', '18+', NULL, NULL, 12, 200000, 'DANG_AP_DUNG')
ON CONFLICT ("maGoi") DO UPDATE SET
    "tenGoi" = EXCLUDED."tenGoi",
    "doTuoiApDung" = EXCLUDED."doTuoiApDung",
    "gioiTinhApDung" = EXCLUDED."gioiTinhApDung",
    "nhomDoiTuongApDung" = EXCLUDED."nhomDoiTuongApDung",
    "chuKy" = EXCLUDED."chuKy",
    "dinhMucChiTra" = EXCLUDED."dinhMucChiTra",
    "trangThai" = EXCLUDED."trangThai";

INSERT INTO public."CHIDINHGOIKHAM"
    ("maChiDinh", "tenChiDinh", "donGia", "batBuoc", "maGoi")
VALUES
    ('DEMO_CD_TQ_01', 'Khám tổng quát', 80000, TRUE, 'DEMO_GK_TQ_18_29'),
    ('DEMO_CD_TQ_02', 'Đo sinh hiệu', 20000, TRUE, 'DEMO_GK_TQ_18_29'),
    ('DEMO_CD_TQ_03', 'Xét nghiệm cơ bản', 90000, TRUE, 'DEMO_GK_TQ_18_29'),
    ('DEMO_CD_TQ_04', 'Tư vấn sức khỏe', 30000, FALSE, 'DEMO_GK_TQ_18_29'),

    ('DEMO_CD_TM_01', 'Đo huyết áp', 20000, TRUE, 'DEMO_GK_TIM_MACH_18_PLUS'),
    ('DEMO_CD_TM_02', 'Đánh giá nguy cơ tim mạch', 30000, TRUE, 'DEMO_GK_TIM_MACH_18_PLUS'),
    ('DEMO_CD_TM_03', 'Xét nghiệm mỡ máu', 90000, TRUE, 'DEMO_GK_TIM_MACH_18_PLUS'),
    ('DEMO_CD_TM_04', 'Tư vấn sức khỏe tim mạch', 30000, FALSE, 'DEMO_GK_TIM_MACH_18_PLUS'),

    ('DEMO_CD_DH_01', 'Đo đường huyết', 50000, TRUE, 'DEMO_GK_DUONG_HUYET_18_PLUS'),
    ('DEMO_CD_DH_02', 'Đánh giá BMI', 20000, TRUE, 'DEMO_GK_DUONG_HUYET_18_PLUS'),
    ('DEMO_CD_DH_03', 'Xét nghiệm HbA1c', 100000, TRUE, 'DEMO_GK_DUONG_HUYET_18_PLUS'),
    ('DEMO_CD_DH_04', 'Tư vấn dinh dưỡng', 30000, FALSE, 'DEMO_GK_DUONG_HUYET_18_PLUS')
ON CONFLICT ("maChiDinh") DO UPDATE SET
    "tenChiDinh" = EXCLUDED."tenChiDinh",
    "donGia" = EXCLUDED."donGia",
    "batBuoc" = EXCLUDED."batBuoc",
    "maGoi" = EXCLUDED."maGoi";

COMMIT;
