package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ShareCodeHistoryItemResponse(
        UUID id,
        String type,
        String maskedCode,
        OffsetDateTime createdAt,
        OffsetDateTime expiresAt,
        String status
) {}
