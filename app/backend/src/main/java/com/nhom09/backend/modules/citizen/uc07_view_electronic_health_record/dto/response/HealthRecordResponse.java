package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

public record HealthRecordResponse(
        String recordCode,
        String bloodType,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        Demographics demographics,
        List<MedicalNote> medicalNotes,
        List<Immunization> immunizations,
        List<Exam> exams
) {
    public record Demographics(String fullName, LocalDate dateOfBirth, String gender,
                               String maskedCccd, String phoneNumber, String targetGroup) {}
    public record MedicalNote(String type, String content, LocalDate recordedAt) {}
    public record Immunization(String vaccineName, LocalDate vaccinatedAt, Integer dose) {}
    public record VitalSigns(BigDecimal heightCm, BigDecimal weightKg, BigDecimal waistCm,
                             Integer systolic, Integer diastolic, Integer heartRate,
                             BigDecimal temperatureC, BigDecimal bmi) {}
    public record LabResult(String name, String value, String unit, OffsetDateTime recordedAt) {}
    public record HealthAlert(String type, String message, Integer suggestedRisk,
                              OffsetDateTime createdAt) {}
    public record Medicine(String code, String name, String unit, Integer quantity,
                           String dosage, String instruction, Integer days) {}
    public record Prescription(String code, LocalDate prescribedAt, String advice,
                               String status, List<Medicine> medicines) {}
    public record FollowUp(LocalDate date, String advice, String status, LocalTime time) {}
    public record Exam(String code, OffsetDateTime examinedAt, String preliminaryDiagnosis,
                       Integer confirmedRiskLevel, String conclusion, String status,
                       VitalSigns vitals, List<LabResult> labResults, List<HealthAlert> alerts,
                       List<Prescription> prescriptions, List<FollowUp> followUps, String advice) {}
}
