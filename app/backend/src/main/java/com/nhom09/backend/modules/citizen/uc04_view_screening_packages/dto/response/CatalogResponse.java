package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CatalogResponse(Profile profile, List<Summary> packages) {
    public record Profile(Integer age, String gender, String targetGroup, List<String> missingFields) {}
    public record Summary(String code, String name, String ageRange, String gender,
                          List<String> targetGroups, Integer cycleMonths, BigDecimal coverageLimit,
                          int serviceCount, List<String> servicePreview,
                          boolean cycleAvailable, boolean bookingPending, LocalDate nextAvailableDate,
                          int monthsRemaining, int daysRemaining) {}
    public record ServiceItem(String code, String name, BigDecimal price, Boolean mandatory) {}
    public record Detail(Summary packageInfo, Profile profile, List<ServiceItem> services) {}
}
