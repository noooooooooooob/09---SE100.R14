package com.nhom09.backend.common.identity.auth.dto.response;

import com.nhom09.backend.common.identity.user.model.enums.Role;

import java.util.UUID;

public record RegisterResponse(
        UUID id,
        String cccd,
        String fullName,
        String phoneNumber,
        String healthRecordCode,
        Role role
) {
}
