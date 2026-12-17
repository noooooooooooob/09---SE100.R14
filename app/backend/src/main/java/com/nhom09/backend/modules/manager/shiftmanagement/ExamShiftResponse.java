package com.nhom09.backend.modules.manager.shiftmanagement;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record ExamShiftResponse(
        UUID id,
        String stationCode,
        String stationName,
        UUID doctorId,
        String doctorName,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int booked,
        String editBlockedReason
) {
    public record DoctorOption(UUID id, String name, String code) {
    }
}
