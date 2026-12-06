package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record BookingSlotResponse(
        UUID shiftId,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        String doctorName,
        int remainingSeats,
        boolean available
) {}
