package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto;

import java.math.BigDecimal;

/** gender: ALL | NAM | NU. ageRange = null nghĩa là mọi lứa tuổi. */
public record ScreeningPackageResponse(
        String code,
        String name,
        String ageRange,
        String gender,
        Integer cycleMonths,
        BigDecimal coverageLimit,
        boolean active
) {
}
