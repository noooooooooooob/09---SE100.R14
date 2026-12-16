package com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCitizenProfileRequest(
        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^(0\\d{9,10}|\\+84\\d{9,10})$", message = "Số điện thoại không hợp lệ")
        String phoneNumber,

        @NotBlank(message = "Địa chỉ thường trú không được để trống")
        @Size(max = 300, message = "Địa chỉ thường trú tối đa 300 ký tự")
        String permanentAddress,

        @Size(max = 300, message = "Địa chỉ tạm trú tối đa 300 ký tự")
        String temporaryAddress
) {
}
