package com.nhom09.backend.common.model;

import java.util.List;
import java.util.Map;

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;

/** Defines the result fields for a service whose result type comes from the catalog. */
public final class IndicationResultTemplate {
    private IndicationResultTemplate() {}

    public enum ResultType { NUMBER, MULTI_VALUE, TEXT, CHOICE, UNSPECIFIED }
    public record ResultField(String code, String label, ResultType type, String unit, List<String> options) {}

    public static final String FASTING_GLUCOSE_NAME = "Đường huyết lúc đói";
    private static final String RESULT = "result";
    private static final Map<String, String> NUMBER_UNITS = Map.of(
            normalize(FASTING_GLUCOSE_NAME), "mmol/L",
            normalize("Xét nghiệm đường huyết mao mạch"), "mmol/L",
            normalize("Đo đường huyết"), "mmol/L",
            normalize("Cholesterol toàn phần"), "mmol/L",
            normalize("Đánh giá BMI"), "kg/m²",
            normalize("Xét nghiệm HbA1c"), "%");

    private static final List<ResultField> URINALYSIS = List.of(
            text("glucose", "Glucose"), text("bilirubin", "Bilirubin"), text("ketones", "Cetone"),
            text("specific-gravity", "Tỷ trọng"), text("blood", "Máu"), text("ph", "pH"),
            text("protein", "Protein"), text("urobilinogen", "Urobilinogen"), text("nitrite", "Nitrit"),
            text("leukocytes", "Bạch cầu"));
    private static final Map<String, List<ResultField>> MULTI_VALUE_FIELDS = Map.of(
            normalize("Tổng phân tích nước tiểu 10 thông số"), URINALYSIS,
            normalize("Đo huyết áp"), List.of(
                    number("systolic", "Tâm thu", "mmHg"),
                    number("diastolic", "Tâm trương", "mmHg")),
            normalize("Xét nghiệm mỡ máu"), List.of(
                    number("total-cholesterol", "Cholesterol toàn phần", "mmol/L"),
                    number("hdl", "HDL-C", "mmol/L"),
                    number("ldl", "LDL-C", "mmol/L"),
                    number("triglycerides", "Triglycerid", "mmol/L")));
    private static final List<ResultField> DEFAULT_COMPONENTS = List.of(
            text("component-1", "Thông số 1"), text("component-2", "Thông số 2"));

    public static List<ResultField> fields(String name, ResultType resultType) {
        String key = normalize(name);
        return switch (resultType) {
            case NUMBER -> List.of(number(RESULT, "Kết quả", NUMBER_UNITS.get(key)));
            case TEXT -> List.of(text(RESULT, "Kết quả"));
            case CHOICE -> List.of(new ResultField(RESULT, "Kết quả", ResultType.CHOICE, null,
                    List.of("Âm tính", "Dương tính", "Không xác định")));
            case MULTI_VALUE -> MULTI_VALUE_FIELDS.getOrDefault(key, DEFAULT_COMPONENTS);
            case UNSPECIFIED -> List.of();
        };
    }

    private static ResultField text(String code, String label) {
        return new ResultField(code, label, ResultType.TEXT, null, List.of());
    }

    private static ResultField number(String code, String label, String unit) {
        return new ResultField(code, label, ResultType.NUMBER, unit, List.of());
    }
}
