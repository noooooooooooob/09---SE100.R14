package com.nhom09.backend.common.identity.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(max = 64) String identifier,
        @NotBlank String password
) {
}
