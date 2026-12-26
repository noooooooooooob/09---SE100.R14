CREATE TABLE IF NOT EXISTS public."PHIENDANGNHAP" (
    "idPhien" uuid PRIMARY KEY,
    "idTaiKhoan" uuid NOT NULL REFERENCES public."TAIKHOAN" ("idTaiKhoan") ON DELETE CASCADE,
    "hetHan" timestamp with time zone NOT NULL
);

CREATE INDEX IF NOT EXISTS phiendangnhap_taikhoan_hethan_idx
    ON public."PHIENDANGNHAP" ("idTaiKhoan", "hetHan");

ALTER TABLE public."PHIENDANGNHAP" ENABLE ROW LEVEL SECURITY;
