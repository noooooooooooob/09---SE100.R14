package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.IndicationResultTemplate;
import com.nhom09.backend.common.model.IndicationResultTemplate.ResultField;
import com.nhom09.backend.common.model.IndicationResultTemplate.ResultType;
import com.nhom09.backend.common.model.entity.KetQuaCanLamSang;
import com.nhom09.backend.common.model.entity.PhieuKham;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.PackageServiceRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenLabResultRepository;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Indication;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.LabResult;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service.IndicationCatalog;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;

@Service
@RequiredArgsConstructor
class DoctorLabService {
    private static final Map<String, LegacyDefinition> LEGACY = Map.of(
            "fasting-glucose", new LegacyDefinition(IndicationResultTemplate.FASTING_GLUCOSE_NAME, "mmol/L", true),
            "total-cholesterol", new LegacyDefinition("Cholesterol toàn phần", "mmol/L", true),
            "ecg", new LegacyDefinition("Điện tim (ECG)", "Kết quả", false));

    private final PackageServiceRepository packages;
    private final CitizenLabResultRepository results;
    private final DoctorContext context;
    private final IndicationCatalog catalog;

    List<Indication> indications(PhieuKham exam) {
        if (exam.getMaGoi() == null) return List.of();
        var packageIndications = packages.findByMaGoiInOrderByMaChiDinhAsc(List.of(exam.getMaGoi()));
        if (packageIndications.isEmpty()) return List.of();
        var types = new HashMap<String, ResultType>();
        for (var service : catalog.entries()) {
            types.putIfAbsent(normalize(service.name()), service.resultType());
        }
        return packageIndications.stream().map(row -> {
            String name = row.getTenChiDinh();
            var type = types.getOrDefault(normalize(name), ResultType.UNSPECIFIED);
            return new Indication(row.getMaChiDinh(), name, type, IndicationResultTemplate.fields(name, type));
        }).toList();
    }

    List<LabResult> list(String examCode) {
        return rows(examCode).stream()
                .sorted(Comparator.comparing(KetQuaCanLamSang::getTenXetNghiem, Comparator.nullsLast(String::compareTo))
                        .thenComparing(KetQuaCanLamSang::getIdKetQua))
                .map(row -> new LabResult(row.getTenXetNghiem(), row.getGiaTri(), row.getDonVi(),
                        row.getThoiDiem(), row.getMaChiDinh(), row.getMaThanhPhan()))
                .toList();
    }

    boolean hasResults(String examCode) {
        return !rows(examCode).isEmpty();
    }

    Update update(PhieuKham exam, Map<String, String> legacy, Map<String, Map<String, String>> chosen) {
        String code = exam.getMaPhieuKham();
        var current = rows(code);
        boolean changed = updateLegacy(code, legacy, current);
        if (chosen != null && !chosen.isEmpty()) {
            changed |= updateIndications(exam, chosen, current);
        }
        return new Update(changed, fastingGlucose(changed ? rows(code) : current));
    }

    private boolean updateIndications(PhieuKham exam, Map<String, Map<String, String>> chosen,
                                      List<KetQuaCanLamSang> current) {
        var allowed = new HashMap<String, Indication>();
        indications(exam).forEach(item -> allowed.put(item.maChiDinh(), item));
        var saved = new HashMap<String, Map<String, KetQuaCanLamSang>>();
        for (var row : current) {
            if (row.getMaChiDinh() != null) {
                saved.computeIfAbsent(row.getMaChiDinh(), ignored -> new HashMap<>()).put(row.getMaThanhPhan(), row);
            }
        }

        boolean changed = false;
        for (var entry : chosen.entrySet()) {
            Indication indication = allowed.get(entry.getKey());
            if (indication == null || indication.fields().isEmpty()) {
                throw new IllegalArgumentException("Chỉ định không có mẫu kết quả hợp lệ trong gói của phiếu khám.");
            }
            Map<String, String> values = entry.getValue() == null ? Map.of() : entry.getValue();
            var fieldCodes = indication.fields().stream().map(ResultField::code).toList();
            if (!fieldCodes.containsAll(values.keySet())) {
                throw new IllegalArgumentException("Kết quả có thông số không thuộc chỉ định " + indication.name() + ".");
            }
            var previous = saved.getOrDefault(indication.maChiDinh(), Map.of());
            for (var field : indication.fields()) {
                String value = validatedValue(field, values.get(field.code()));
                String name = indication.resultType() == ResultType.MULTI_VALUE
                        ? indication.name() + " · " + field.label() : indication.name();
                changed |= write(exam.getMaPhieuKham(), previous.get(field.code()), name, field.unit(), value,
                        indication.maChiDinh(), field.code());
            }
        }
        return changed;
    }

    private boolean updateLegacy(String code, Map<String, String> changes, List<KetQuaCanLamSang> current) {
        if (changes == null || changes.isEmpty()) return false;
        var byName = new HashMap<String, KetQuaCanLamSang>();
        current.stream().filter(row -> row.getMaChiDinh() == null)
                .forEach(row -> byName.putIfAbsent(row.getTenXetNghiem(), row));
        boolean changed = false;
        for (var entry : changes.entrySet()) {
            var definition = LEGACY.get(entry.getKey());
            if (definition == null) throw new IllegalArgumentException("Chỉ số cận lâm sàng không hợp lệ.");
            String value = clean(entry.getValue());
            if (definition.numeric() && value != null) number(value);
            changed |= write(code, byName.get(definition.name()), definition.name(), definition.unit(), value, null, null);
        }
        return changed;
    }

    private boolean write(String code, KetQuaCanLamSang row, String name, String unit, String value,
                          String indicationId, String fieldCode) {
        if (Objects.equals(value, row == null ? null : row.getGiaTri())) return false;
        if (value == null) {
            results.delete(row);
        } else {
            if (row == null) row = new KetQuaCanLamSang();
            row.setMaPhieuKham(code);
            row.setTenXetNghiem(name);
            row.setDonVi(unit);
            row.setGiaTri(value);
            row.setThoiDiem(context.now());
            row.setMaChiDinh(indicationId);
            row.setMaThanhPhan(fieldCode);
            results.save(row);
        }
        return true;
    }

    private List<KetQuaCanLamSang> rows(String code) {
        return results.findByMaPhieuKhamIn(List.of(code));
    }

    private static String validatedValue(ResultField field, String raw) {
        String value = clean(raw);
        if (value == null) return null;
        if (field.type() == ResultType.NUMBER) return number(value).toPlainString();
        if (field.type() == ResultType.CHOICE && !field.options().contains(value)) {
            throw new IllegalArgumentException("Chọn kết quả trong danh sách của chỉ định.");
        }
        return value;
    }

    private static BigDecimal fastingGlucose(List<KetQuaCanLamSang> rows) {
        return rows.stream().filter(row -> row.getGiaTri() != null && "mmol/L".equals(row.getDonVi())
                        && normalize(IndicationResultTemplate.FASTING_GLUCOSE_NAME).equals(normalize(row.getTenXetNghiem())))
                .sorted(Comparator.comparing(row -> row.getMaChiDinh() == null))
                .map(row -> {
                    try {
                        return number(row.getGiaTri());
                    } catch (IllegalArgumentException ignored) {
                        return null;
                    }
                }).filter(Objects::nonNull).findFirst().orElse(null);
    }

    private static BigDecimal number(String value) {
        try {
            BigDecimal parsed = new BigDecimal(value.replace(',', '.'));
            if (parsed.signum() >= 0 && parsed.precision() <= 12 && Math.abs((long) parsed.scale()) <= 8) return parsed;
        } catch (NumberFormatException ignored) {
            // The input must be a numeric result in the configured unit.
        }
        throw new IllegalArgumentException("Kết quả cận lâm sàng phải là số không âm hợp lệ.");
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    record Update(boolean changed, BigDecimal fastingGlucose) {}
    private record LegacyDefinition(String name, String unit, boolean numeric) {}
}
