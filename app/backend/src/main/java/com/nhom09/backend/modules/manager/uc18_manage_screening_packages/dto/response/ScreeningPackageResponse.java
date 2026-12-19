package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto;

import java.math.BigDecimal;
import java.util.List;

/** gender: ALL | NAM | NU. ageRange = null nghĩa là mọi lứa tuổi. */
public record ScreeningPackageResponse(
        String code,
        String name,
        String ageRange,
        String gender,
        List<String> targetGroups,
        Integer cycleMonths,
        BigDecimal coverageLimit,
        boolean active,
        List<SaveScreeningPackageRequest.Indication> indications
) {
}
