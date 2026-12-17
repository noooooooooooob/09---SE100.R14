package com.nhom09.backend.modules.manager.shiftmanagement;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record ExamShiftRequest(
        @NotBlank(message = "Vui lòng chọn trạm y tế")
        @Size(max = 64, message = "Mã trạm y tế không hợp lệ")
        String stationCode,
        @NotNull(message = "Vui lòng chọn bác sĩ") UUID doctorId,
        @NotNull(message = "Vui lòng chọn ngày khám") LocalDate date,
        @NotNull(message = "Vui lòng nhập giờ bắt đầu") LocalTime startTime,
        @NotNull(message = "Vui lòng nhập giờ kết thúc") LocalTime endTime
) {
}
