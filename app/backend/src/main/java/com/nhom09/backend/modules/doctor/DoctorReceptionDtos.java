package com.nhom09.backend.modules.doctor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class DoctorReceptionDtos {
    private DoctorReceptionDtos() {}

    public enum LookupMethod { QR, CCCD }
    public enum AppointmentStatus { WAITING, IN_PROGRESS, COMPLETED }
    public enum InsuranceStatus { VERIFIED, UNVERIFIED, EXPIRED, INVALID }
    public enum CoverageSource { BHYT, NGAN_SACH }

    public record Lookup(@NotNull LookupMethod method, @NotBlank @Size(max = 255) String value,
                         @Size(max = 64) String expectedAppointmentId) {
        public Lookup(LookupMethod method, String value) {
            this(method, value, null);
        }
    }

    public record Appointment(
            String id, UUID patientId, String fullName, String maskedCccd, String maskedPhone,
            Integer age, LocalDate dateOfBirth, String gender, String packageName,
            String time, String slot, AppointmentStatus status, InsuranceStatus insuranceStatus,
            CoverageSource coverageSource, Integer queueNumber, String examCode) {}

    public record Schedule(LocalDate date, String stationCode, String stationName, int dailyLimit,
                           List<Appointment> appointments) {}
}
