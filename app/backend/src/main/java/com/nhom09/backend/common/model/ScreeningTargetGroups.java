package com.nhom09.backend.common.model;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Cú pháp nhóm đối tượng của GOIKHAM, dùng chung khi quản lý và lọc gói khám. */
public final class ScreeningTargetGroups {
    private static final Set<String> UNRESTRICTED = Set.of("", "TAT CA", "MOI DOI TUONG", "MOI LUA TUOI", "ALL");

    private ScreeningTargetGroups() {
    }

    public static List<String> parse(String value) {
        if (UNRESTRICTED.contains(normalize(value))) return List.of();
        return Arrays.stream(value.split("[;,|]"))
                .map(String::trim)
                .filter(group -> !group.isEmpty())
                .distinct()
                .toList();
    }

    public static String normalize(String value) {
        return value == null ? "" : Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                .toUpperCase(Locale.ROOT).replace('_', ' ').replaceAll("\\s+", " ").trim();
    }
}
