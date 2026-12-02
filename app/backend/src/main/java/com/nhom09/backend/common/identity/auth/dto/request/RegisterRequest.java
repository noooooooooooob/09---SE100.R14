package com.nhom09.backend.common.identity.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Size(max = 64) String identifier,
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Size(min = 8, max = 64) String password
) {
}
