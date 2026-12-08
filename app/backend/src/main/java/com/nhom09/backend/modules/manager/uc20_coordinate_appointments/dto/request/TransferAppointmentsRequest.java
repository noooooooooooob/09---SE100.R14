package com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record TransferAppointmentsRequest(
        @NotNull(message = "Vui lòng chọn ca khám nguồn")
        UUID fromShiftId,

        @NotNull(message = "Vui lòng chọn ca khám đích")
        UUID toShiftId,

        @NotNull(message = "Số lượng lịch cần chuyển không được để trống")
        @Min(value = 1, message = "Cần chuyển ít nhất 1 lịch hẹn")
        Integer count
) {
}
