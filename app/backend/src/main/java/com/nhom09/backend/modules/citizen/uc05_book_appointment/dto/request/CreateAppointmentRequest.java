package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request;

import java.util.UUID;

public record CreateAppointmentRequest(
        String packageCode,
        UUID shiftId
) {}