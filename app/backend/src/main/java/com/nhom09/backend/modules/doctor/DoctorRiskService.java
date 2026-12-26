package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.entity.CanhBao;
import com.nhom09.backend.common.model.entity.ThamSo;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenHealthAlertRepository;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Vitals;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class DoctorRiskService {
    private static final String RULE_KEY = "UC27_RULES";
    private static final String ALERT_PREFIX = "UC27_";
    private static final Set<String> METRICS = Set.of("BMI", "SYSTOLIC", "DIASTOLIC", "WAIST_CM", "FASTING_GLUCOSE");

    private final DoctorParameterRepository parameters;
    private final CitizenHealthAlertRepository alerts;
    private final DoctorContext context;
    private final ObjectMapper json;

    public Integer refresh(String examCode, Vitals vitals, BigDecimal bmi, BigDecimal fastingGlucose) {
        Map<String, BigDecimal> values = new HashMap<>();
        values.put("BMI", bmi);
        values.put("SYSTOLIC", vitals.systolic() == null ? null : BigDecimal.valueOf(vitals.systolic()));
        values.put("DIASTOLIC", vitals.diastolic() == null ? null : BigDecimal.valueOf(vitals.diastolic()));
        values.put("WAIST_CM", vitals.waistCm());
        values.put("FASTING_GLUCOSE", fastingGlucose);
        List<Rule> applicable = activeRules().stream()
                .filter(rule -> rule.matches(values.get(rule.metric())))
                .toList();
        List<CanhBao> existing = alerts.findByMaPhieuKhamIn(List.of(examCode)).stream()
                .filter(alert -> Objects.toString(alert.getLoaiCanhBao(), "").startsWith(ALERT_PREFIX))
                .toList();
        alerts.deleteAll(existing);
        alerts.saveAll(applicable.stream().filter(rule -> rule.message() != null && !rule.message().isBlank())
                .map(rule -> {
                    CanhBao alert = new CanhBao();
                    alert.setMaPhieuKham(examCode);
                    alert.setLoaiCanhBao(ALERT_PREFIX + rule.metric());
                    alert.setThongDiep(rule.message());
                    alert.setMucNguyCoGoiY(rule.riskLevel());
                    alert.setNgayTao(context.now());
                    return alert;
                }).toList());
        return applicable.stream().map(Rule::riskLevel).max(Integer::compareTo).orElse(null);
    }

    public List<String> configuredMetrics() {
        return activeRules().stream().map(Rule::metric).distinct().toList();
    }

    private List<Rule> activeRules() {
        String raw = parameters.findById(RULE_KEY).filter(row -> Boolean.TRUE.equals(row.getTinhTrang()))
                .map(ThamSo::getGiaTri).orElse(null);
        if (raw == null || raw.isBlank()) return List.of();
        try {
            Rule[] rules = json.readValue(raw, Rule[].class);
            if (rules != null && java.util.Arrays.stream(rules).allMatch(rule -> rule != null && rule.valid())) {
                return List.of(rules);
            }
        } catch (JacksonException ignored) {
            // Fail explicitly when the configured assessment cannot be evaluated.
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Cấu hình đánh giá nguy cơ UC27 không hợp lệ.");
    }

    public record Rule(String metric, BigDecimal minInclusive, BigDecimal maxExclusive, int riskLevel, String message) {
        boolean valid() {
            return metric != null && METRICS.contains(metric)
                    && (minInclusive != null || maxExclusive != null)
                    && (minInclusive == null || maxExclusive == null || minInclusive.compareTo(maxExclusive) < 0)
                    && riskLevel >= 1 && riskLevel <= 4;
        }

        boolean matches(BigDecimal value) {
            return value != null && (minInclusive == null || value.compareTo(minInclusive) >= 0)
                    && (maxExclusive == null || value.compareTo(maxExclusive) < 0);
        }
    }
}
