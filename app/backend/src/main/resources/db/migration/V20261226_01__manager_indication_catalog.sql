-- Only import services actually assigned to packages; no synthetic catalog rows.
CREATE TABLE "DANHMUCCHIDINH" (
    "maDichVu" varchar(16) PRIMARY KEY,
    "tenChiDinh" varchar(150) NOT NULL,
    "kieuKetQua" varchar(20) NOT NULL CHECK ("kieuKetQua" IN ('NUMBER','MULTI_VALUE','TEXT','CHOICE','UNSPECIFIED')),
    "dangApDung" boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX "uq_danhmucchidinh_name" ON "DANHMUCCHIDINH" (lower(trim("tenChiDinh")));
-- Preserve the old codes/types for matching names, without inserting unassigned services.
WITH known(code, name, kind) AS (VALUES
    ('DV01', 'Xét nghiệm đường huyết mao mạch', 'NUMBER'),
    ('DV02', 'Tổng phân tích nước tiểu 10 thông số', 'MULTI_VALUE'),
    ('DV03', 'Đo điện tim ECG', 'TEXT'),
    ('DV04', 'Siêu âm ổ bụng', 'TEXT'),
    ('DV05', 'Xét nghiệm tìm máu ẩn trong phân', 'CHOICE'),
    ('DV06', 'Đánh giá BMI', 'UNSPECIFIED'),
    ('DV07', 'Đánh giá nguy cơ tim mạch', 'UNSPECIFIED'),
    ('DV08', 'Đo đường huyết', 'UNSPECIFIED'),
    ('DV09', 'Đo huyết áp', 'UNSPECIFIED'),
    ('DV10', 'Đo sinh hiệu', 'UNSPECIFIED'),
    ('DV11', 'Khám tổng quát', 'UNSPECIFIED'),
    ('DV12', 'Tư vấn dinh dưỡng', 'UNSPECIFIED'),
    ('DV13', 'Tư vấn sức khỏe', 'UNSPECIFIED'),
    ('DV14', 'Tư vấn sức khỏe tim mạch', 'UNSPECIFIED'),
    ('DV15', 'Xét nghiệm cơ bản', 'UNSPECIFIED'),
    ('DV16', 'Xét nghiệm HbA1c', 'UNSPECIFIED'),
    ('DV17', 'Xét nghiệm mỡ máu', 'UNSPECIFIED')
), existing AS (
    SELECT DISTINCT ON (lower(trim("tenChiDinh"))) trim("tenChiDinh") AS name
    FROM "CHIDINHGOIKHAM" WHERE nullif(trim("tenChiDinh"), '') IS NOT NULL
    ORDER BY lower(trim("tenChiDinh")), "tenChiDinh"
)
INSERT INTO "DANHMUCCHIDINH" ("maDichVu", "tenChiDinh", "kieuKetQua")
SELECT coalesce(k.code, 'DB' || substr(md5(lower(e.name)), 1, 14)), e.name,
       coalesce(k.kind, 'UNSPECIFIED')
FROM existing e LEFT JOIN known k ON lower(k.name) = lower(e.name);

-- The Spring backend accesses the catalog via its database role, not the public Supabase API.
ALTER TABLE "DANHMUCCHIDINH" ENABLE ROW LEVEL SECURITY;
