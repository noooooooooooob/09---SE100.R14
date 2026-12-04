package com.nhom09.backend.common.identity.auth.controller;

import com.nhom09.backend.common.identity.auth.dto.request.DevPasswordResetRequest;
import com.nhom09.backend.common.identity.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth/dev")
public class DevPasswordResetController {
    private final AuthService authService;
    private final boolean enabled;

    public DevPasswordResetController(
            AuthService authService,
            @Value("${app.auth.dev-reset-enabled:false}") boolean enabled
    ) {
        this.authService = authService;
        this.enabled = enabled;
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody DevPasswordResetRequest request) {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }

        authService.resetPasswordForDevelopment(request.identifier(), request.newPassword());
    }
}
