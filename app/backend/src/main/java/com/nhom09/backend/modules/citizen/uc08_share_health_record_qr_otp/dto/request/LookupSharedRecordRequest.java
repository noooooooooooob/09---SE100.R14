package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LookupSharedRecordRequest(
        @NotBlank(message = "Vui lòng nhập hoặc quét mã chia sẻ.")
        @Size(max = 32, message = "Mã chia sẻ không hợp lệ.")
        String code
) {}
