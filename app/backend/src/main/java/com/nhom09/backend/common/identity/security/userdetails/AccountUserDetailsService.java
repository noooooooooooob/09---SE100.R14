package com.nhom09.backend.common.identity.security.userdetails;

import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class AccountUserDetailsService implements UserDetailsService {
    private final AccountRepository accountRepository;

    public AccountUserDetailsService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String raw = identifier.trim();
        String normalized = raw.toLowerCase(Locale.ROOT);
        String phone = toLocalPhone(raw);
        String altPhone = toIntlPhone(phone);

        return accountRepository.findByLoginIdentifier(normalized, phone, altPhone)
                .map(AccountPrincipal::new)
                .orElseThrow(() -> new UsernameNotFoundException("Tài khoản không tồn tại"));
    }

    public static String toLocalPhone(String value) {
        String cleaned = value.trim().replaceAll("\\s+", "");
        if (cleaned.startsWith("+84")) {
            return "0" + cleaned.substring(3);
        }
        return cleaned;
    }

    public static String toIntlPhone(String localPhone) {
        if (localPhone.matches("^0\\d{9,10}$")) {
            return "+84" + localPhone.substring(1);
        }
        return localPhone;
    }
}
