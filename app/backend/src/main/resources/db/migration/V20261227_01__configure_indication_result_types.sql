-- Fill the defaults for existing services without replacing types already set by managers.
UPDATE public."DANHMUCCHIDINH" AS service
SET "kieuKetQua" = configured.result_type
FROM (VALUES
    ('DV06', 'Đánh giá BMI', 'NUMBER'),
    ('DV07', 'Đánh giá nguy cơ tim mạch', 'TEXT'),
    ('DV08', 'Đo đường huyết', 'NUMBER'),
    ('DV09', 'Đo huyết áp', 'MULTI_VALUE'),
    ('DV10', 'Đo sinh hiệu', 'TEXT'),
    ('DV11', 'Khám tổng quát', 'TEXT'),
    ('DV12', 'Tư vấn dinh dưỡng', 'TEXT'),
    ('DV13', 'Tư vấn sức khỏe', 'TEXT'),
    ('DV14', 'Tư vấn sức khỏe tim mạch', 'TEXT'),
    ('DV15', 'Xét nghiệm cơ bản', 'TEXT'),
    ('DV16', 'Xét nghiệm HbA1c', 'NUMBER'),
    ('DV17', 'Xét nghiệm mỡ máu', 'MULTI_VALUE')
) AS configured(code, name, result_type)
WHERE service."maDichVu" = configured.code
  AND lower(trim(service."tenChiDinh")) = lower(configured.name)
  AND service."kieuKetQua" = 'UNSPECIFIED';
