package com.nhom09.backend.modules.citizen.dashboard;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;

/** Dữ liệu tổng hợp an toàn cho trang tổng quan của chính người dân đang đăng nhập. */
public record CitizenDashboardResponse(
        String fullName,
        String maskedCccd,
        String maskedHealthRecordCode,
        OffsetDateTime healthRecordUpdatedAt,
        ContactSummary contact,
        ScreeningSummary screening,
        LatestExamSummary latestExam,
        AppointmentSummary upcomingAppointment
) {
    public record ContactSummary(boolean complete, boolean phonePresent, boolean addressPresent) {}

    public record ScreeningSummary(
            int calendarYear,
            int annualLimit,
            int completedThisYear,
            int reservedThisYear,
            int remainingThisYear,
            String insuranceStatus
    ) {}

    public record LatestExamSummary(
            BigDecimal bmi,
            OffsetDateTime examinedAt,
            Integer confirmedRiskLevel
    ) {}

    public record AppointmentSummary(
            String registrationCode,
            String packageName,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime,
            String clinicName,
            String status,
            boolean qrAvailable
    ) {}
}
