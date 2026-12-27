package com.nhom09.backend.common.identity.auth.service;

import com.nhom09.backend.common.identity.auth.dto.request.ChangePasswordRequest;
import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.auth.dto.request.RegisterRequest;
import com.nhom09.backend.common.identity.auth.dto.response.LoginResponse;
import com.nhom09.backend.common.identity.auth.dto.response.RegisterResponse;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.user.repository.AccountSessionRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import com.nhom09.backend.common.model.enums.Gender;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AccountRepository accountRepository;
    @Mock
    private AccountSessionRepository sessions;
    @Mock
    private NguoiDungRepository nguoiDungRepository;
    @Mock
    private NguoiDanRepository nguoiDanRepository;
    @Mock
    private SoSucKhoeRepository soSucKhoeRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        // 32+ byte Base64 secret for HS256
        String base64Secret = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
        jwtService = new JwtService(base64Secret, 1_800_000L);
        authService = new AuthService(
                accountRepository,
                sessions,
                nguoiDungRepository,
                nguoiDanRepository,
                soSucKhoeRepository,
                passwordEncoder,
                jwtService
        );
    }

    @Test
    void registerCitizenCreatesAccountNguoiDanAndSoSucKhoe() {
        RegisterRequest request = new RegisterRequest(
                "079204001234",
                "Nguyễn Văn A",
                "+84901234567",
                LocalDate.of(2000, 1, 15),
                Gender.NAM,
                "123 Đường Lê Lợi, TP.HCM",
                "MatKhau123!"
        );

        when(accountRepository.existsByIdentifier("079204001234")).thenReturn(false);
        when(nguoiDanRepository.existsByCccd("079204001234")).thenReturn(false);
        when(nguoiDungRepository.existsBySoDienThoai("0901234567")).thenReturn(false);
        when(nguoiDungRepository.existsBySoDienThoai("+84901234567")).thenReturn(false);
        when(accountRepository.existsByIdentifier("0901234567")).thenReturn(false);

        UUID accountId = UUID.randomUUID();
        UUID nguoiDungId = UUID.randomUUID();
        when(accountRepository.save(any(Account.class))).thenAnswer(invocation -> {
            Account saved = invocation.getArgument(0);
            saved.setId(accountId);
            saved.getNguoiDung().setIdNguoiDung(nguoiDungId);
            return saved;
        });

        RegisterResponse response = authService.registerCitizen(request);

        assertEquals(accountId, response.id());
        assertEquals("079204001234", response.cccd());
        assertEquals("0901234567", response.phoneNumber());
        assertEquals("SSK-079204001234", response.healthRecordCode());
        assertEquals(Role.NGUOI_DAN, response.role());

        ArgumentCaptor<NguoiDan> nguoiDanCaptor = ArgumentCaptor.forClass(NguoiDan.class);
        verify(nguoiDanRepository).save(nguoiDanCaptor.capture());
        assertEquals(nguoiDungId, nguoiDanCaptor.getValue().getIdNguoiDung());
        assertEquals("123 Đường Lê Lợi, TP.HCM", nguoiDanCaptor.getValue().getDiaChiThuongTru());

        ArgumentCaptor<SoSucKhoe> soSucKhoeCaptor = ArgumentCaptor.forClass(SoSucKhoe.class);
        verify(soSucKhoeRepository).save(soSucKhoeCaptor.capture());
        assertEquals("SSK-079204001234", soSucKhoeCaptor.getValue().getMaSo());
        assertEquals(nguoiDungId, soSucKhoeCaptor.getValue().getIdNguoiDan());
    }

    @Test
    void registerCitizenRejectsDuplicateCccd() {
        RegisterRequest request = new RegisterRequest(
                "079204001234",
                "Nguyễn Văn A",
                "0901234567",
                null,
                Gender.NAM,
                "TP.HCM",
                "MatKhau123!"
        );
        when(accountRepository.existsByIdentifier("079204001234")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> authService.registerCitizen(request)
        );
        assertEquals("CCCD đã được đăng ký tài khoản", ex.getMessage());
        verify(accountRepository, never()).save(any());
    }

    @Test
    void loginReturnsJwtAndCitizenMeta() {
        Account account = new Account(
                "079204001234",
                "Nguyễn Văn A",
                passwordEncoder.encode("MatKhau123!"),
                Role.NGUOI_DAN
        );
        UUID accountId = UUID.randomUUID();
        UUID nguoiDungId = UUID.randomUUID();
        account.setId(accountId);
        account.getNguoiDung().setIdNguoiDung(nguoiDungId);
        account.getNguoiDung().setSoDienThoai("0901234567");

        NguoiDan nguoiDan = new NguoiDan();
        nguoiDan.setIdNguoiDung(nguoiDungId);
        nguoiDan.setCccd("079204001234");

        SoSucKhoe soSucKhoe = new SoSucKhoe();
        soSucKhoe.setMaSo("SSK-079204001234");
        soSucKhoe.setIdNguoiDan(nguoiDungId);

        stubLogin("0901234567", "+84901234567", account);
        when(nguoiDanRepository.findById(nguoiDungId)).thenReturn(Optional.of(nguoiDan));
        when(soSucKhoeRepository.findByIdNguoiDan(nguoiDungId)).thenReturn(Optional.of(soSucKhoe));

        LoginResponse response = authService.login(new LoginRequest("0901234567", "MatKhau123!"));

        assertNotNull(response.token());
        assertNotNull(jwtService.parse(response.token()).getId());
        assertEquals("079204001234", jwtService.extractSubject(response.token()));
        assertEquals("079204001234", response.cccd());
        assertEquals("SSK-079204001234", response.healthRecordCode());
        assertEquals(Role.NGUOI_DAN, response.role());
    }

    @Test
    void loginRejectsLockedAccount() {
        Account account = new Account(
                "bacsi01",
                "BS Trần Văn B",
                passwordEncoder.encode("MatKhau123!"),
                Role.BAC_SI
        );
        account.setStatus(AccountStatus.KHOA);

        stubLogin("bacsi01", "bacsi01", account);

        assertThrows(
                LockedException.class,
                () -> authService.login(new LoginRequest("bacsi01", "MatKhau123!"))
        );
    }

    @Test
    void loginRejectsWrongPassword() {
        Account account = new Account(
                "079204001234",
                "Nguyễn Văn A",
                passwordEncoder.encode("MatKhau123!"),
                Role.NGUOI_DAN
        );
        stubLogin("079204001234", "079204001234", account);

        assertThrows(
                BadCredentialsException.class,
                () -> authService.login(new LoginRequest("079204001234", "SaiMatKhau"))
        );
    }

    @Test
    void changePasswordUpdatesHash() {
        Account account = new Account(
                "079204001234",
                "Nguyễn Văn A",
                passwordEncoder.encode("OldPass123!"),
                Role.NGUOI_DAN
        );
        account.setId(UUID.randomUUID());
        AccountPrincipal principal = new AccountPrincipal(account);

        when(accountRepository.findByIdForAuthUpdate(account.getId())).thenReturn(Optional.of(account));

        authService.changePassword(principal, new ChangePasswordRequest("OldPass123!", "NewPass123!"));

        assertTrue(passwordEncoder.matches("NewPass123!", account.getPasswordHash()));
        verify(accountRepository).save(account);
        verify(sessions).revokeAll(account.getId());
    }

    private void stubLogin(String login, String alternatePhone, Account account) {
        if (account.getId() == null) account.setId(UUID.randomUUID());
        when(accountRepository.findLoginAccountId(login, login, alternatePhone))
                .thenReturn(Optional.of(account.getId()));
        when(accountRepository.findByIdForAuthUpdate(account.getId())).thenReturn(Optional.of(account));
    }
}
