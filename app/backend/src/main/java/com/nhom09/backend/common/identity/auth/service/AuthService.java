package com.nhom09.backend.common.identity.auth.service;

import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.dto.request.RegisterRequest;
import com.nhom09.backend.common.identity.auth.dto.response.AccountResponse;
import com.nhom09.backend.common.identity.auth.dto.response.AuthResponse;
import com.nhom09.backend.common.identity.security.jwt.JwtService;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class AuthService {
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            AccountRepository accountRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AccountResponse registerCitizen(RegisterRequest request) {
        String identifier = normalizeIdentifier(request.identifier());
        validateBcryptPassword(request.password());
        if (accountRepository.existsByIdentifier(identifier)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Identifier is already registered");
        }

        Account account = new Account(
                identifier,
                request.fullName().trim(),
                passwordEncoder.encode(request.password()),
                Role.NGUOI_DAN
        );
        return AccountResponse.from(accountRepository.save(account));
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = normalizeIdentifier(request.identifier());
        try {
            var authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(identifier, request.password()));
            AccountPrincipal principal = (AccountPrincipal) authentication.getPrincipal();
            return new AuthResponse(
                    jwtService.createAccessToken(principal),
                    "Bearer",
                    jwtService.getExpirationSeconds(),
                    AccountResponse.from(principal)
            );
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid identifier or password");
        }
    }

    private static String normalizeIdentifier(String identifier) {
        return identifier.trim().toLowerCase(Locale.ROOT);
    }

    public static void validateBcryptPassword(String password) {
        int bytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (bytes < 8 || bytes > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must be between 8 and 72 UTF-8 bytes for BCrypt"
            );
        }
    }
}
