package com.nhom09.backend.common.identity.auth.service;

import com.nhom09.backend.common.identity.auth.dto.request.ChangePasswordRequest;
import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.dto.request.RegisterRequest;
import com.nhom09.backend.common.identity.auth.dto.response.AccountResponse;
import com.nhom09.backend.common.identity.auth.dto.response.LoginResponse;
import com.nhom09.backend.common.identity.auth.dto.response.RegisterResponse;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.security.userdetails.AccountUserDetailsService;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.AccountSession;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.user.repository.AccountSessionRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {
    private final AccountRepository accountRepository;
    private final AccountSessionRepository sessions;
    private final NguoiDungRepository nguoiDungRepository;
    private final NguoiDanRepository nguoiDanRepository;
    private final SoSucKhoeRepository soSucKhoeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            AccountRepository accountRepository,
            AccountSessionRepository sessions,
            NguoiDungRepository nguoiDungRepository,
            NguoiDanRepository nguoiDanRepository,
            SoSucKhoeRepository soSucKhoeRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.accountRepository = accountRepository;
        this.sessions = sessions;
        this.nguoiDungRepository = nguoiDungRepository;
        this.nguoiDanRepository = nguoiDanRepository;
        this.soSucKhoeRepository = soSucKhoeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse registerCitizen(RegisterRequest request) {
        String cccd = request.cccd().trim();
        String phone = AccountUserDetailsService.toLocalPhone(request.phoneNumber());
        String fullName = request.fullName().trim();
        String address = request.diaChiThuongTru().trim();

        validateBcryptPassword(request.password());

        if (accountRepository.existsByIdentifier(cccd) || nguoiDanRepository.existsByCccd(cccd)) {
            throw new IllegalArgumentException("CCCD đã được đăng ký tài khoản");
        }
        if (nguoiDungRepository.existsBySoDienThoai(phone)
                || nguoiDungRepository.existsBySoDienThoai(AccountUserDetailsService.toIntlPhone(phone))
                || accountRepository.existsByIdentifier(phone)) {
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        }

        Account account = new Account(
                cccd,
                fullName,
                passwordEncoder.encode(request.password()),
                Role.NGUOI_DAN
        );
        NguoiDung nguoiDung = account.getNguoiDung();
        nguoiDung.setNgaySinh(request.ngaySinh());
        nguoiDung.setGioiTinh(request.gioiTinh());
        nguoiDung.setSoDienThoai(phone);

        Account savedAccount = accountRepository.save(account);
        UUID nguoiDungId = savedAccount.getNguoiDung().getIdNguoiDung();

        NguoiDan nguoiDan = new NguoiDan();
        nguoiDan.setIdNguoiDung(nguoiDungId);
        nguoiDan.setCccd(cccd);
        nguoiDan.setDiaChiThuongTru(address);
        nguoiDanRepository.save(nguoiDan);

        String healthRecordCode = "SSK-" + cccd;
        OffsetDateTime now = OffsetDateTime.now();
        SoSucKhoe soSucKhoe = new SoSucKhoe();
        soSucKhoe.setMaSo(healthRecordCode);
        soSucKhoe.setNgayKhoiTao(now);
        soSucKhoe.setNgayCapNhat(now);
        soSucKhoe.setIdNguoiDan(nguoiDungId);
        soSucKhoeRepository.save(soSucKhoe);

        return new RegisterResponse(
                savedAccount.getId(),
                cccd,
                fullName,
                phone,
                healthRecordCode,
                savedAccount.getRole()
        );
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        String identifier = request.identifier().strip().toLowerCase(Locale.ROOT);
        String compact = identifier.replaceAll("\\s+", "");
        boolean numericIdentifier = compact.matches("(?:\\d{12}|0\\d{9,10}|\\+84\\d{9,10})");
        String normalized = numericIdentifier ? compact : identifier;
        String phone = numericIdentifier ? AccountUserDetailsService.toLocalPhone(normalized) : normalized;
        String altPhone = AccountUserDetailsService.toIntlPhone(phone);

        Account account = accountRepository.findLoginAccountId(normalized, phone, altPhone)
                .flatMap(accountRepository::findByIdForAuthUpdate)
                .filter(a -> passwordEncoder.matches(request.password(), a.getPasswordHash()))
                .orElseThrow(() -> new BadCredentialsException("Sai tài khoản hoặc mật khẩu"));

        if (!account.isActive()) {
            throw new LockedException("Tài khoản đã bị khóa. Vui lòng liên hệ quản lý.");
        }

        String token = issueToken(account);
        CitizenMeta meta = resolveCitizenMeta(account);

        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                account.getId(),
                account.getIdentifier(),
                account.getFullName(),
                account.getNguoiDung() != null ? account.getNguoiDung().getSoDienThoai() : null,
                meta.cccd(),
                meta.healthRecordCode(),
                account.getRole()
        );
    }

    @Transactional(readOnly = true)
    public AccountResponse getCurrentAccount(AccountPrincipal principal) {
        Account account = accountRepository.findById(principal.getAccountId())
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy tài khoản"));
        CitizenMeta meta = resolveCitizenMeta(account);

        return new AccountResponse(
                account.getId(),
                account.getIdentifier(),
                account.getFullName(),
                account.getNguoiDung() != null ? account.getNguoiDung().getSoDienThoai() : null,
                meta.cccd(),
                meta.healthRecordCode(),
                account.getRole()
        );
    }

    @Transactional
    public void logout(AccountPrincipal user) {
        if (user.getRole() == Role.QUAN_LY) {
            jwtService.endManagerSessions(user.getAccountId());
        } else if (user.getSessionId() != null) {
            sessions.revoke(user.getSessionId(), user.getAccountId());
        }
    }

    @Transactional
    public void changePassword(AccountPrincipal principal, ChangePasswordRequest request) {
        Account account = accountRepository.findByIdForAuthUpdate(principal.getAccountId())
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy tài khoản"));

        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không đúng");
        }
        if (account.getRole() == Role.QUAN_LY &&
                request.newPassword().codePointCount(0, request.newPassword().length()) < 8)
            throw new IllegalArgumentException("Mật khẩu mới cần ít nhất 8 ký tự");
        validateBcryptPassword(request.newPassword());
        if (passwordEncoder.matches(request.newPassword(), account.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        replacePassword(account, request.newPassword());
    }

    @Transactional
    public void resetPasswordForDevelopment(String identifier, String newPassword) {
        String normalized = identifier.trim().toLowerCase(Locale.ROOT);
        String phone = AccountUserDetailsService.toLocalPhone(identifier);
        String altPhone = AccountUserDetailsService.toIntlPhone(phone);

        validateBcryptPassword(newPassword);
        Account account = accountRepository.findLoginAccountId(normalized, phone, altPhone)
                .flatMap(accountRepository::findByIdForAuthUpdate)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản tương ứng"));

        replacePassword(account, newPassword);
    }

    private void replacePassword(Account account, String newPassword) {
        account.setPasswordHash(passwordEncoder.encode(newPassword));
        accountRepository.save(account);
        if (account.getRole() == Role.QUAN_LY) {
            jwtService.endManagerSessions(account.getId());
        } else {
            sessions.revokeAll(account.getId());
        }
    }

    private String issueToken(Account account) {
        if (account.getRole() == Role.QUAN_LY) {
            return jwtService.generateManagerToken(account.getIdentifier(), account.getId());
        }
        var issued = jwtService.generateSessionToken(account.getIdentifier());
        sessions.deleteExpired(account.getId(), Instant.now());
        sessions.save(new AccountSession(issued.sessionId(), account.getId(), issued.expiresAt()));
        return issued.token();
    }

    private CitizenMeta resolveCitizenMeta(Account account) {
        if (account.getRole() != Role.NGUOI_DAN || account.getNguoiDung() == null) {
            return new CitizenMeta(null, null);
        }
        UUID nguoiDungId = account.getNguoiDung().getIdNguoiDung();
        String cccd = nguoiDanRepository.findById(nguoiDungId)
                .map(NguoiDan::getCccd)
                .orElse(null);
        String healthRecordCode = soSucKhoeRepository.findByIdNguoiDan(nguoiDungId)
                .map(SoSucKhoe::getMaSo)
                .orElse(null);
        return new CitizenMeta(cccd, healthRecordCode);
    }

    public static void validateBcryptPassword(String password) {
        int bytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (bytes < 8 || bytes > 72) {
            throw new IllegalArgumentException("Mật khẩu phải từ 8 đến 72 ký tự");
        }
    }

    private record CitizenMeta(String cccd, String healthRecordCode) {
    }
}
