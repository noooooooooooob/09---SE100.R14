package com.nhom09.backend.common.identity.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "CCCD hoặc số điện thoại không được để trống")
        @Size(max = 64, message = "CCCD hoặc số điện thoại không hợp lệ")
        String identifier,

        @NotBlank(message = "Mật khẩu không được để trống")
        String password
) {
}
