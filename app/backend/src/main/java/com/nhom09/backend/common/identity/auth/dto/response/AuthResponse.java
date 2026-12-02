package com.nhom09.backend.common.identity.auth.dto.response;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        AccountResponse account
) {
}
