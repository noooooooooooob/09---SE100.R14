package com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.service;

import com.nhom09.backend.common.identity.auth.service.AuthService;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.security.userdetails.AccountUserDetailsService;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.manager.shared.PageResponse;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.CreateDoctorAccountRequest;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.DoctorAccountResponse;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.repository.BacSiRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.UUID;

/** UC17 – Quản lý tài khoản bác sĩ: xem danh sách, tạo mới, khóa, mở khóa. */
@Service
public class DoctorAccountService {
    private static final String DOCTOR_ACTIVE = "Đang hoạt động";

    private final AccountRepository accountRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final BacSiRepository bacSiRepository;
    private final TramYTeRepository tramYTeRepository;
    private final PasswordEncoder passwordEncoder;

    public DoctorAccountService(
            AccountRepository accountRepository,
            NguoiDungRepository nguoiDungRepository,
            BacSiRepository bacSiRepository,
            TramYTeRepository tramYTeRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.accountRepository = accountRepository;
        this.nguoiDungRepository = nguoiDungRepository;
        this.bacSiRepository = bacSiRepository;
        this.tramYTeRepository = tramYTeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PageResponse<DoctorAccountResponse> search(String keyword, AccountStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        boolean allStatus = status == null;
        AccountStatus statusParam = allStatus ? AccountStatus.HOAT_DONG : status;
        return PageResponse.from(
                bacSiRepository.search(toLikePattern(keyword), allStatus, statusParam, pageable)
        );
    }

    @Transactional
    public DoctorAccountResponse create(CreateDoctorAccountRequest request) {
        String fullName = request.fullName().trim();
        String phone = AccountUserDetailsService.toLocalPhone(request.phoneNumber());
        String intlPhone = AccountUserDetailsService.toIntlPhone(phone);
        String identifier = (StringUtils.hasText(request.identifier()) ? request.identifier().trim() : phone)
                .toLowerCase(Locale.ROOT);
        String maBacSi = request.maBacSi().trim();
        String soChungChi = request.soChungChi().trim();
        String maTram = request.maTram().trim();

        AuthService.validateBcryptPassword(request.password());

        // Đăng nhập tìm theo (tên đăng nhập | số điện thoại) nên hai giá trị này không được trùng chéo nhau.
        if (accountRepository.existsByIdentifier(identifier) || nguoiDungRepository.existsBySoDienThoai(identifier)) {
            throw new IllegalArgumentException("Tên đăng nhập đã được sử dụng");
        }
        if (nguoiDungRepository.existsBySoDienThoai(phone)
                || nguoiDungRepository.existsBySoDienThoai(intlPhone)
                || accountRepository.existsByIdentifier(phone)) {
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        }
        if (bacSiRepository.existsByMaBacSi(maBacSi)) {
            throw new IllegalArgumentException("Mã bác sĩ đã tồn tại");
        }
        if (bacSiRepository.existsBySoChungChi(soChungChi)) {
            throw new IllegalArgumentException("Số chứng chỉ hành nghề đã tồn tại");
        }

        if (!tramYTeRepository.existsById(maTram)) {
            throw new IllegalArgumentException("Trạm y tế không tồn tại");
        }

        Account account = new Account(identifier, fullName, passwordEncoder.encode(request.password()), Role.BAC_SI);
        NguoiDung nguoiDung = account.getNguoiDung();
        nguoiDung.setNgaySinh(request.ngaySinh());
        nguoiDung.setGioiTinh(request.gioiTinh());
        nguoiDung.setSoDienThoai(phone);
        Account saved = accountRepository.save(account);

        BacSi bacSi = new BacSi();
        bacSi.setIdNguoiDung(saved.getNguoiDung().getIdNguoiDung());
        bacSi.setMaBacSi(maBacSi);
        bacSi.setSoChungChi(soChungChi);
        bacSi.setChuyenKhoa(request.chuyenKhoa().trim());
        bacSi.setTrangThaiHanhNghe(DOCTOR_ACTIVE);
        bacSi.setMaTram(maTram);
        bacSiRepository.save(bacSi);

        return loadDetail(saved.getId());
    }

    @Transactional
    public DoctorAccountResponse lock(UUID accountId, AccountPrincipal actor) {
        return changeStatus(accountId, AccountStatus.KHOA, actor);
    }

    @Transactional
    public DoctorAccountResponse unlock(UUID accountId, AccountPrincipal actor) {
        return changeStatus(accountId, AccountStatus.HOAT_DONG, actor);
    }

    private DoctorAccountResponse changeStatus(UUID accountId, AccountStatus target, AccountPrincipal actor) {
        Account account = accountRepository.findById(accountId)
                .filter(a -> a.getRole() == Role.BAC_SI)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản bác sĩ"));

        if (account.getId().equals(actor.getAccountId())) {
            throw new IllegalArgumentException("Không thể thay đổi trạng thái tài khoản của chính mình");
        }
        if (account.getStatus() != target) {
            account.setStatus(target);
            accountRepository.save(account);
        }
        return loadDetail(accountId);
    }

    private DoctorAccountResponse loadDetail(UUID accountId) {
        return bacSiRepository.findDetailByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản bác sĩ"));
    }

    /** Chữ thường, bọc %...%, escape % _ ! bằng '!' để người dùng gõ ký tự đặc biệt không bị hiểu là wildcard. */
    private static String toLikePattern(String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return "%";
        }
        String escaped = keyword.trim().toLowerCase(Locale.ROOT)
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");
        return "%" + escaped + "%";
    }
}
