package com.nhom09.backend.common.identity.user.model.enums;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class AccountStatusConverterTest {
    private final AccountStatusConverter converter = new AccountStatusConverter();

    @Test
    void convertsVietnameseDatabaseValues() {
        assertEquals(AccountStatus.HOAT_DONG, converter.convertToEntityAttribute("Hoạt động"));
        assertEquals(AccountStatus.KHOA, converter.convertToEntityAttribute("Khóa"));
        assertEquals("Hoạt động", converter.convertToDatabaseColumn(AccountStatus.HOAT_DONG));
        assertEquals("Khóa", converter.convertToDatabaseColumn(AccountStatus.KHOA));
    }
}
