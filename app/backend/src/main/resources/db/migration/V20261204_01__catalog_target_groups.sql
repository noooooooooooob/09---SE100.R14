
-- UC04: NULL/blank means all groups; multiple groups are separated by semicolons.
-- Does not add sample packages or alter existing package data.

ALTER TABLE public."GOIKHAM"
    ADD COLUMN IF NOT EXISTS "nhomDoiTuongApDung" VARCHAR(500);

COMMENT ON COLUMN public."GOIKHAM"."nhomDoiTuongApDung" IS
    'UC04: NULL = tất cả nhóm; các nhóm giới hạn được phân cách bằng dấu chấm phẩy, đối chiếu NGUOIDAN.nhomDoiTuong';
