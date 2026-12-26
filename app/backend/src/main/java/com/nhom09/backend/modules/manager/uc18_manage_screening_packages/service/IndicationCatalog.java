package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service;

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Mã dịch vụ dùng chung trong UC18, tách biệt với maChiDinh của từng gói.
 * CSDL chỉ lưu tên dịch vụ. Giữ ổn định cả mã và tên khi bổ sung danh mục.
 */
public final class IndicationCatalog {
    private IndicationCatalog() {}

    public enum ResultType { NUMBER, MULTI_VALUE, TEXT, CHOICE, UNSPECIFIED }
    public record Entry(String code, String name, ResultType resultType) {}

    static final List<Entry> SERVICES = List.of(
            new Entry("DV01", "Xét nghiệm đường huyết mao mạch", ResultType.NUMBER),
            new Entry("DV02", "Tổng phân tích nước tiểu 10 thông số", ResultType.MULTI_VALUE),
            new Entry("DV03", "Đo điện tim ECG", ResultType.TEXT),
            new Entry("DV04", "Siêu âm ổ bụng", ResultType.TEXT),
            new Entry("DV05", "Xét nghiệm tìm máu ẩn trong phân", ResultType.CHOICE),
            // Các tên đã có trong gói cũ, chưa có quy định về kiểu kết quả.
            new Entry("DV06", "Đánh giá BMI", ResultType.UNSPECIFIED),
            new Entry("DV07", "Đánh giá nguy cơ tim mạch", ResultType.UNSPECIFIED),
            new Entry("DV08", "Đo đường huyết", ResultType.UNSPECIFIED),
            new Entry("DV09", "Đo huyết áp", ResultType.UNSPECIFIED),
            new Entry("DV10", "Đo sinh hiệu", ResultType.UNSPECIFIED),
            new Entry("DV11", "Khám tổng quát", ResultType.UNSPECIFIED),
            new Entry("DV12", "Tư vấn dinh dưỡng", ResultType.UNSPECIFIED),
            new Entry("DV13", "Tư vấn sức khỏe", ResultType.UNSPECIFIED),
            new Entry("DV14", "Tư vấn sức khỏe tim mạch", ResultType.UNSPECIFIED),
            new Entry("DV15", "Xét nghiệm cơ bản", ResultType.UNSPECIFIED),
            new Entry("DV16", "Xét nghiệm HbA1c", ResultType.UNSPECIFIED),
            new Entry("DV17", "Xét nghiệm mỡ máu", ResultType.UNSPECIFIED)
    );

    private static final Map<String, Entry> BY_NAME = SERVICES.stream().collect(Collectors.toUnmodifiableMap(
            item -> normalize(item.name()), Function.identity()));

    static Entry find(String name) {
        return BY_NAME.get(normalize(name));
    }

    static String codeFor(String name) {
        var entry = find(name);
        return entry == null ? null : entry.code();
    }
}
