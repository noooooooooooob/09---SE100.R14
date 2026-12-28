package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.IndicationResultTemplate.ResultField;
import com.nhom09.backend.common.model.IndicationResultTemplate.ResultType;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class DoctorClinicalDtos {
    private DoctorClinicalDtos() {}

    public record Vitals(
            @Positive @Digits(integer = 4, fraction = 2) BigDecimal heightCm,
            @Positive @Digits(integer = 4, fraction = 2) BigDecimal weightKg,
            @Positive @Digits(integer = 4, fraction = 2) BigDecimal waistCm,
            @Positive Integer systolic, @Positive Integer diastolic, @Positive Integer pulse,
            @Positive @Digits(integer = 3, fraction = 1) BigDecimal temperatureC,
            @Size(max = 3) Map<String, @Size(max = 2000) String> labResults,
            @Size(max = 100) Map<@Size(max = 64) String,
                    @Size(max = 10) Map<@Size(max = 40) String, @Size(max = 2000) String>> indicationResults) {}

    public record Conclusion(
            @NotNull @Min(1) @Max(4) Integer riskLevel,
            @Size(max = 4000) String adjustmentReason,
            @NotBlank @Size(max = 8000) String conclusion) {}

    public record ConclusionDraft(
            @Min(1) @Max(4) Integer riskLevel,
            @Size(max = 4000) String adjustmentReason,
            @Size(max = 8000) String conclusion) {}

    public record MedicineLine(
            @NotBlank @Size(max = 64) String medicineCode, @NotNull @Positive Integer quantity,
            @NotBlank @Size(max = 150) String dosage, @NotBlank @Size(max = 2000) String usage,
            @NotNull @Positive Integer days) {}

    public record Prescription(
            @NotEmpty @Size(max = 50) List<@NotNull @Valid MedicineLine> items,
            @Size(max = 100) String instructions) {}

    public record ReferralRequest(
            @NotBlank @Size(max = 160) String receivingFacility,
            @NotBlank @Size(max = 8000) String referralReason,
            @Size(max = 8000) String medicalHistory, @Size(max = 8000) String clinicalProgress) {}

    public record Completion(
            @NotBlank @Size(max = 8000) String advice,
            Boolean followUpScheduled, LocalDate followUpDate, LocalTime followUpTime,
            Boolean noPrescription, Boolean noReferral, @NotNull Boolean confirmed) {}

    public record Medicine(String code, String name, String unit) {}
    public record Referral(String code, String examCode, String receivingFacility, String referralReason,
                           String medicalHistory, String clinicalProgress, LocalDate createdAt,
                           LocalDate validUntil, String sendStatus) {}
    public record ExamSummary(String code, String appointmentCode, OffsetDateTime examinedAt,
                              String packageCode, String status, Integer riskLevel, UUID patientId, String patientName) {}
    public record RiskRuleStatus(List<String> configuredMetrics) {}
    public record Indication(String maChiDinh, String name, ResultType resultType, List<ResultField> fields) {}
    public record LabResult(String name, String value, String unit, OffsetDateTime recordedAt,
                            String maChiDinh, String fieldCode) {}
    public record ExamDetail(ExamSummary exam, Integer suggestedRiskLevel, String adjustmentReason,
                             String conclusion, ConclusionDraft conclusionDraft, String advice, HealthRecordResponse.VitalSigns vitals,
                             List<LabResult> labResults, List<Indication> indications, List<HealthRecordResponse.HealthAlert> alerts,
                             HealthRecordResponse.Prescription prescription, Referral referral,
                             List<HealthRecordResponse.FollowUp> followUps) {}
}
