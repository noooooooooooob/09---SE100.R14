package com.nhom09.backend.common.identity.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "CCCD, số điện thoại hoặc tên đăng nhập không được để trống")
        @Size(max = 64, message = "Định danh đăng nhập tối đa 64 ký tự")
        String identifier,

        @NotBlank(message = "Mật khẩu không được để trống")
        String password
) {
}
