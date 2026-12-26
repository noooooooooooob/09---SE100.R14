package com.nhom09.backend.common.model;

import java.util.List;
import java.util.Set;

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;

/** Defines the result fields for a service whose result type comes from the catalog. */
public final class IndicationResultTemplate {
    private IndicationResultTemplate() {}

    public enum ResultType { NUMBER, MULTI_VALUE, TEXT, CHOICE, UNSPECIFIED }
    public record ResultField(String code, String label, ResultType type, String unit, List<String> options) {}

    public static final String FASTING_GLUCOSE_NAME = "Đường huyết lúc đói";
    private static final String RESULT = "result";
    private static final Set<String> MMOL_SERVICES = Set.of(normalize(FASTING_GLUCOSE_NAME),
            normalize("Xét nghiệm đường huyết mao mạch"), normalize("Cholesterol toàn phần"));

    private static final List<ResultField> URINALYSIS = List.of(
            text("glucose", "Glucose"), text("bilirubin", "Bilirubin"), text("ketones", "Cetone"),
            text("specific-gravity", "Tỷ trọng"), text("blood", "Máu"), text("ph", "pH"),
            text("protein", "Protein"), text("urobilinogen", "Urobilinogen"), text("nitrite", "Nitrit"),
            text("leukocytes", "Bạch cầu"));

    public static List<ResultField> fields(String name, ResultType resultType) {
        String key = normalize(name);
        return switch (resultType) {
            case NUMBER -> List.of(new ResultField(RESULT, "Kết quả", ResultType.NUMBER,
                    MMOL_SERVICES.contains(key) ? "mmol/L" : null, List.of()));
            case TEXT -> List.of(text(RESULT, "Kết quả"));
            case CHOICE -> List.of(new ResultField(RESULT, "Kết quả", ResultType.CHOICE, null,
                    List.of("Âm tính", "Dương tính", "Không xác định")));
            case MULTI_VALUE -> key.equals(normalize("Tổng phân tích nước tiểu 10 thông số"))
                    ? URINALYSIS : List.of(text("component-1", "Thông số 1"), text("component-2", "Thông số 2"));
            case UNSPECIFIED -> List.of();
        };
    }

    private static ResultField text(String code, String label) {
        return new ResultField(code, label, ResultType.TEXT, null, List.of());
    }
}
