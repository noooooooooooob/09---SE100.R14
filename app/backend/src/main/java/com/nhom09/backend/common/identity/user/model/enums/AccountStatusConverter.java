package com.nhom09.backend.common.identity.user.model.enums;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.text.Normalizer;
import java.util.Locale;

@Converter
public class AccountStatusConverter implements AttributeConverter<AccountStatus, String> {
    @Override
    public String convertToDatabaseColumn(AccountStatus status) {
        if (status == null) return null;
        return switch (status) {
            case HOAT_DONG -> "Hoạt động";
            case KHOA -> "Khóa";
        };
    }

    @Override
    public AccountStatus convertToEntityAttribute(String value) {
        if (value == null) return null;
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toUpperCase(Locale.ROOT)
                .replace(' ', '_');
        return switch (normalized) {
            case "HOAT_DONG", "ACTIVE" -> AccountStatus.HOAT_DONG;
            case "KHOA", "LOCKED" -> AccountStatus.KHOA;
            default -> throw new IllegalArgumentException("Unknown account status: " + value);
        };
    }
}
