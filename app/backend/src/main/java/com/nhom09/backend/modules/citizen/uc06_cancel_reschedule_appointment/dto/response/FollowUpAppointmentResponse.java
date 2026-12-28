package com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.response;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record FollowUpAppointmentResponse(
        UUID id,
        String examCode,
        LocalDate date,
        LocalTime time,
        String advice,
        String status
) {}
