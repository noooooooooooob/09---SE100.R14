package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service;

import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response.CatalogResponse;
import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Unknown restrictions fail closed. Empty restrictions mean all citizens. */
final class CatalogEligibility {
    private CatalogEligibility() {}
    static String normalize(String value) {
        return value == null ? "" : Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                .toUpperCase(Locale.ROOT).replace('_', ' ').replaceAll("\\s+", " ").trim();
    }
    static boolean unrestricted(String value) {
        return List.of("", "TAT CA", "MOI DOI TUONG", "MOI LUA TUOI", "ALL").contains(normalize(value));
    }
    static List<String> groups(String value) {
        return unrestricted(value) ? List.of() : Arrays.stream(value.split("[;,|]"))
                .map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
    }
    static String gender(String value) {
        String normalized = normalize(value);
        return switch (normalized) {
            case "NAM", "MALE" -> "NAM";
            case "NU", "FEMALE" -> "NU";
            case "KHAC", "OTHER" -> "KHAC";
            case "NAM/NU", "NAM, NU", "NAM VA NU", "NAM NU" -> "NAM_NU";
            default -> unrestricted(value) ? "ALL" : "UNKNOWN";
        };
    }
    static boolean ageMatches(String rule, Integer age) {
        if (unrestricted(rule)) return true;
        if (age == null || age < 0) return false;
        String value = normalize(rule).replace("TUOI", "").trim()
                .replace('–', '-').replace('—', '-');
        var range = Pattern.compile("(?:TU )?(\\d{1,3})\\s*(?:-|DEN)\\s*(\\d{1,3})").matcher(value);
        if (range.matches()) {
            int low = Integer.parseInt(range.group(1)), high = Integer.parseInt(range.group(2));
            return low <= high && age >= low && age <= high;
        }
        var lower = Pattern.compile("(?:>=\\s*|TU )(\\d{1,3})(?:\\s*TRO LEN)?|(\\d{1,3})\\s*\\+").matcher(value);
        if (lower.matches()) return age >= Integer.parseInt(lower.group(1) != null ? lower.group(1) : lower.group(2));
        var under = Pattern.compile("(?:<\\s*|DUOI )(\\d{1,3})").matcher(value);
        if (under.matches()) return age < Integer.parseInt(under.group(1));
        var over = Pattern.compile("(?:>\\s*|TREN )(\\d{1,3})").matcher(value);
        if (over.matches()) return age > Integer.parseInt(over.group(1));
        var upper = Pattern.compile("<=\\s*(\\d{1,3})").matcher(value);
        if (upper.matches()) return age <= Integer.parseInt(upper.group(1));
        if (value.matches("\\d{1,3}")) return age == Integer.parseInt(value);
        return false;
    }
    static boolean matches(GoiKham item, CatalogResponse.Profile profile) {
        if (!normalize(item.getTrangThai()).equals("DANG AP DUNG")) return false;
        if (!ageMatches(item.getDoTuoiApDung(), profile.age())) return false;
        String requiredGender = gender(item.getGioiTinhApDung());
        if (!requiredGender.equals("ALL") && !requiredGender.equals(profile.gender())
                && !(requiredGender.equals("NAM_NU") && List.of("NAM", "NU").contains(profile.gender() == null ? "" : profile.gender()))) return false;
        List<String> groups = groups(item.getNhomDoiTuongApDung());
        return groups.isEmpty() || (profile.targetGroup() != null && groups.stream()
                .anyMatch(group -> normalize(group).equals(normalize(profile.targetGroup()))));
    }
}
