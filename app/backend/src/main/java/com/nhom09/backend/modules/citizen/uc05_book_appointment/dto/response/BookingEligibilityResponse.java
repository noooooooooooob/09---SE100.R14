package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response;

import java.time.LocalDate;
import java.util.List;

public record BookingEligibilityResponse(
        boolean bhytVerified,
        String bhytStatus,
        LocalDate bhytExpiryDate,
        int entitlementYear,
        boolean freeRightAvailable,
        boolean hasActiveAppointment,
        boolean canBook,
        List<String> blockers
) {}
