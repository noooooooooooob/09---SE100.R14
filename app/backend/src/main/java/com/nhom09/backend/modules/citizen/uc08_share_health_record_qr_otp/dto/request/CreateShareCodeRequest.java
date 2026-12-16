package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateShareCodeRequest(
        @NotBlank @Pattern(regexp = "(?i)QR|OTP", message = "Loại mã chỉ hỗ trợ QR hoặc OTP") String type
) {}
