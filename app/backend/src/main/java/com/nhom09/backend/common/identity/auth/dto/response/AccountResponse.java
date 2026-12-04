package com.nhom09.backend.common.identity.auth.dto.response;

import com.nhom09.backend.common.identity.user.model.enums.Role;

import java.util.UUID;

public record AccountResponse(
        UUID id,
        String identifier,
        String fullName,
        String phoneNumber,
        String cccd,
        String healthRecordCode,
        Role role
) {
}
