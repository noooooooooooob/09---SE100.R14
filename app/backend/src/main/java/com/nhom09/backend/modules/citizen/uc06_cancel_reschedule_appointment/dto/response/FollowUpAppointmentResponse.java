package com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.response;

import java.time.LocalDate;
import java.util.UUID;

public record FollowUpAppointmentResponse(
        UUID id,
        String examCode,
        LocalDate date,
        String advice,
        String status
) {}
