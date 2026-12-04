package com.nhom09.backend.common.identity.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DevPasswordResetRequest(
        @NotBlank(message = "Định danh tài khoản không được để trống") @Size(max = 64) String identifier,
        @NotBlank(message = "Mật khẩu mới không được để trống") @Size(min = 8, max = 64) String newPassword
) {
}
