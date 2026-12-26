package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response;

public record AppointmentResponse(
        String id,
        String code,
        String qrCodeValue,
        String packageCode,
        String packageName,
        String date,
        String timeSlot,
        String startTimeShort,
        String stationId,
        String locationName,
        String address,
        String status,
        long hoursRemaining,
        boolean laKhamMienPhi
) {}
