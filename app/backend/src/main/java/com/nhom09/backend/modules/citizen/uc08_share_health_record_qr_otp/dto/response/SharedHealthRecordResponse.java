package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response;

import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;

import java.time.OffsetDateTime;

public record SharedHealthRecordResponse(
        String shareType,
        OffsetDateTime createdAt,
        OffsetDateTime expiresAt,
        OffsetDateTime accessedAt,
        HealthRecordResponse record
) {}
