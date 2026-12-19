package com.nhom09.backend.common.identity.auth.controller;

import com.nhom09.backend.common.identity.auth.dto.request.ChangePasswordRequest;
import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.dto.request.RegisterRequest;
import com.nhom09.backend.common.identity.auth.dto.response.AccountResponse;
import com.nhom09.backend.common.identity.auth.dto.response.LoginResponse;
import com.nhom09.backend.common.identity.auth.dto.response.RegisterResponse;
import com.nhom09.backend.common.identity.auth.service.AuthService;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerCitizen(request));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    public ResponseEntity<AccountResponse> me(@AuthenticationPrincipal AccountPrincipal principal) {
        return ResponseEntity.ok(authService.getCurrentAccount(principal));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal AccountPrincipal principal) {
        authService.logout(principal);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @AuthenticationPrincipal AccountPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        authService.changePassword(principal, request);
        return ResponseEntity.ok(Map.of(
                "message", "Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới."
        ));
    }
}
