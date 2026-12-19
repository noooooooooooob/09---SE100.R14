package com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Dùng chung cho tạo mới và sửa chỉ tiêu khám. */
public record SaveExamQuotaRequest(
        /** "Đợt khám", ví dụ "Quý 4/2026". */
        @NotBlank(message = "Đợt khám không được để trống")
        @Size(max = 100, message = "Đợt khám tối đa 100 ký tự")
        String period,

        @NotBlank(message = "Vui lòng chọn trạm y tế")
        String stationCode,

        @NotNull(message = "Số lượng hạn ngạch không được để trống")
        @Min(value = 1, message = "Hạn ngạch tối thiểu là 1 lượt")
        @Max(value = 1_000_000, message = "Hạn ngạch tối đa 1.000.000 lượt")
        Integer limit,

        @NotNull(message = "Từ ngày không được để trống")
        LocalDate startDate,

        @NotNull(message = "Đến ngày không được để trống")
        LocalDate endDate,
        @Size(max = 120) String area
) {
}
