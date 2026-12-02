package com.nhom09.backend.common.identity.user;

import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.auth.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Component
public class BootstrapManager implements ApplicationRunner {
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final String identifier;
    private final String fullName;
    private final String password;

    public BootstrapManager(
            AccountRepository accountRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.bootstrap.manager.identifier:}") String identifier,
            @Value("${app.bootstrap.manager.full-name:}") String fullName,
            @Value("${app.bootstrap.manager.password:}") String password
    ) {
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
        this.identifier = identifier;
        this.fullName = fullName;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (identifier.isBlank() || fullName.isBlank() || password.isBlank()) {
            return;
        }

        String normalizedIdentifier = identifier.trim().toLowerCase(Locale.ROOT);
        if (accountRepository.existsByIdentifier(normalizedIdentifier)) {
            return;
        }
        AuthService.validateBcryptPassword(password);
        accountRepository.save(new Account(
                normalizedIdentifier,
                fullName.trim(),
                passwordEncoder.encode(password),
                Role.QUAN_LY
        ));
    }
}
