package com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record AppointmentOptionsResponse(List<Clinic> clinics, List<Shift> shifts) {
    public record Clinic(String id, String name, String address, String area) {}
    public record Shift(UUID id, String clinicId, LocalDate date, LocalTime startTime,
                        LocalTime endTime, String doctorId, String doctorName,
                        int remainingSeats, boolean laKhamMienPhi) {}
}
