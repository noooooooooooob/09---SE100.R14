package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/** Dùng chung cho tạo mới và sửa gói khám. Mã gói do hệ thống tự sinh. */
public record SaveScreeningPackageRequest(
        @NotBlank(message = "Tên gói không được để trống")
        @Size(max = 200, message = "Tên gói tối đa 200 ký tự")
        String name,

        /** Ví dụ "18-59", ">= 60", "< 18". Để trống = mọi lứa tuổi. */
        @Size(max = 50, message = "Độ tuổi tối đa 50 ký tự")
        String ageRange,

        /** ALL | NAM | NU */
        @NotBlank(message = "Vui lòng chọn giới tính")
        @Pattern(regexp = "ALL|NAM|NU", message = "Giới tính không hợp lệ")
        String gender,

        /** Dấu chấm phẩy ngăn cách các nhóm. Chuỗi rỗng áp dụng cho mọi nhóm. */
        @Size(max = 500, message = "Nhóm đối tượng tối đa 500 ký tự")
        String targetGroups,

        @NotNull(message = "Chu kỳ khám không được để trống")
        @Min(value = 1, message = "Chu kỳ khám tối thiểu 1 tháng")
        @Max(value = 600, message = "Chu kỳ khám tối đa 600 tháng")
        Integer cycleMonths,

        @NotNull(message = "Định mức chi trả không được để trống")
        @DecimalMin(value = "0", message = "Định mức chi trả không được âm")
        @Digits(integer = 12, fraction = 2, message = "Định mức chi trả không hợp lệ")
        BigDecimal coverageLimit
) {
}
