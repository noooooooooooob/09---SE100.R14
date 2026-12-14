package com.nhom09.backend.modules.citizen.share;

import java.time.OffsetDateTime;

public record ShareCodeResponse(String type, String code, OffsetDateTime createdAt,
                                OffsetDateTime expiresAt, long expiresInSeconds) {}
