package com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Cũng được dùng làm constructor expression trong JPQL (ExamQuotaRepository),
 * nên thứ tự và kiểu các tham số phải khớp với câu SELECT NEW.
 */
public record ExamQuotaResponse(
        UUID id,
        String period,
        String stationCode,
        String stationName,
        Integer limit,
        Integer used,
        LocalDate startDate,
        LocalDate endDate,
        String area, Long actual
) {
}
