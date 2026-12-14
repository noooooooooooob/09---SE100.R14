package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request;

import java.util.UUID;
import jakarta.validation.constraints.NotNull;

public record RescheduleAppointmentRequest(
        @NotNull UUID newShiftId
) {}
