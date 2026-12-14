package com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record AdjustDailyLimitRequest(
        @NotNull(message = "Vui lòng chọn bác sĩ")
        UUID doctorId,

        @NotNull(message = "Vui lòng chọn ngày")
        LocalDate date,

        @NotNull(message = "Định mức không được để trống")
        @Min(value = 1, message = "Định mức tối thiểu là 1 lượt")
        @Max(value = 50, message = "Định mức tối đa 50 lượt/bác sĩ/ngày")
        Integer limit
) {
}
