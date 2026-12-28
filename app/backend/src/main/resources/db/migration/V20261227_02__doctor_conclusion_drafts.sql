ALTER TABLE public."PHIEUKHAM"
    ADD COLUMN "mucNguyCoNhap" integer,
    ADD COLUMN "lyDoDieuChinhNhap" text,
    ADD COLUMN "ketLuanNhap" text;

-- The previous workflow stored drafts and confirmations in the same fields.
-- Open encounters need explicit confirmation. Keep the previous input for review.
UPDATE public."PHIEUKHAM"
SET "mucNguyCoNhap" = "mucNguyCoXacNhan",
    "lyDoDieuChinhNhap" = "lyDoDieuChinh",
    "ketLuanNhap" = COALESCE("ketLuan", ''),
    "mucNguyCoXacNhan" = NULL,
    "lyDoDieuChinh" = NULL,
    "ketLuan" = NULL
WHERE "trangThai" = 'DANG_KHAM'
  AND ("mucNguyCoXacNhan" IS NOT NULL OR "lyDoDieuChinh" IS NOT NULL OR "ketLuan" IS NOT NULL);
