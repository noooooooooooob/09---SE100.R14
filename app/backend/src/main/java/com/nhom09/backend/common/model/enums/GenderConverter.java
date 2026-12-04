package com.nhom09.backend.common.model.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.text.Normalizer;
import java.util.Locale;

@Converter
public class GenderConverter implements AttributeConverter<Gender, String> {
    @Override
    public String convertToDatabaseColumn(Gender gender) {
        if (gender == null) return null;
        return switch (gender) {
            case NAM -> "Nam";
            case NU -> "Nữ";
            case KHAC -> "Khác";
        };
    }

    @Override
    public Gender convertToEntityAttribute(String value) {
        if (value == null) return null;
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toUpperCase(Locale.ROOT);
        return switch (normalized) {
            case "NAM", "MALE" -> Gender.NAM;
            case "NU", "FEMALE" -> Gender.NU;
            case "KHAC", "OTHER" -> Gender.KHAC;
            default -> throw new IllegalArgumentException("Unknown gender: " + value);
        };
    }
}
