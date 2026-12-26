-- Retain removed indications for cross-checking results recorded before a package was edited.
ALTER TABLE public."CHIDINHGOIKHAM"
    ADD COLUMN IF NOT EXISTS "dangApDung" boolean NOT NULL DEFAULT true;

ALTER TABLE public."KETQUACANLAMSANG"
    ADD COLUMN IF NOT EXISTS "maChiDinh" varchar(64),
    ADD COLUMN IF NOT EXISTS "maThanhPhan" varchar(40);

-- Flyway can register this migration after an application through the Supabase SQL connection.
DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid='public."KETQUACANLAMSANG"'::regclass
          AND conname='ketquacls_chidinh_fk'
    ) THEN
        ALTER TABLE public."KETQUACANLAMSANG" ADD CONSTRAINT ketquacls_chidinh_fk FOREIGN KEY ("maChiDinh")
            REFERENCES public."CHIDINHGOIKHAM" ("maChiDinh");
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid='public."KETQUACANLAMSANG"'::regclass
          AND conname='ketquacls_chidinh_thanhphan_check'
    ) THEN
        ALTER TABLE public."KETQUACANLAMSANG" ADD CONSTRAINT ketquacls_chidinh_thanhphan_check
            CHECK (("maChiDinh" IS NULL) = ("maThanhPhan" IS NULL));
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conrelid='public."KETQUACANLAMSANG"'::regclass
          AND conname='ketquacls_phieu_chidinh_thanhphan_unique'
    ) THEN
        ALTER TABLE public."KETQUACANLAMSANG" ADD CONSTRAINT ketquacls_phieu_chidinh_thanhphan_unique
            UNIQUE ("maPhieuKham", "maChiDinh", "maThanhPhan");
    END IF;
END
$migration$;

CREATE INDEX IF NOT EXISTS ketquacls_chidinh_idx
    ON public."KETQUACANLAMSANG" ("maChiDinh") WHERE "maChiDinh" IS NOT NULL;
