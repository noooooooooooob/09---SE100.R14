package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response;

import java.time.OffsetDateTime;

public record ShareCodeResponse(String type, String code, OffsetDateTime createdAt,
                                OffsetDateTime expiresAt, long expiresInSeconds) {}
