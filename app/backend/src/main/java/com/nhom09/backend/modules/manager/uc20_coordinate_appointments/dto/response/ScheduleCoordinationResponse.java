package com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Tình hình lịch khám của một ngày, nhóm theo bác sĩ. */
public record ScheduleCoordinationResponse(
        LocalDate date,
        int maxPerDoctor,
        Summary summary,
        List<Slot> slots,
        List<DoctorLoad> doctors
) {
    public record Summary(int doctorsOnDuty, int booked, int available, int fullDoctors) {
    }

    /** Một cột khung giờ. key dạng "07:30-09:00", label dạng "07h30–09h00". */
    public record Slot(String key, String label) {
    }

    public record ShiftLoad(UUID shiftId, String slotKey, String slotLabel, String stationCode, int booked, boolean canReceive) {
    }

    public record DoctorLoad(
            UUID doctorId,
            String doctorName,
            String doctorCode,
            String stationName,
            int limit,
            int total,
            boolean full,
            List<ShiftLoad> shifts
    ) {
    }
}
