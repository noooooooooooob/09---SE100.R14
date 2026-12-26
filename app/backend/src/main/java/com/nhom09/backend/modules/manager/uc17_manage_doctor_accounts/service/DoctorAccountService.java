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
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.UpdateDoctorAccountRequest;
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
    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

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
                bacSiRepository.search(scope.stations(), scope.isGlobal(), toLikePattern(keyword), allStatus, statusParam, pageable)
        );
    }

    @Transactional
    public DoctorAccountResponse create(CreateDoctorAccountRequest request) {
        String fullName = request.fullName().trim();
        String phone = localPhone(request.phoneNumber());
        String intlPhone = AccountUserDetailsService.toIntlPhone(phone);
        String identifier = (StringUtils.hasText(request.identifier()) ? request.identifier().trim() : phone)
                .toLowerCase(Locale.ROOT);
        if (identifier.matches(".*\\s.*")) throw new IllegalArgumentException("Tên đăng nhập không được có khoảng trắng");
        if (identifier.matches("(?:\\+?84|0)\\d{9}") && !phone.equals(localPhone(identifier)))
            throw new IllegalArgumentException("Dùng số điện thoại đã nhập hoặc chọn tên đăng nhập riêng");
        String maBacSi = request.maBacSi().trim();
        String soChungChi = request.soChungChi().trim();
        String maTram = request.maTram().trim();

        scope.check(maTram);
        AuthService.validateBcryptPassword(request.password());
        if (request.password().codePointCount(0, request.password().length()) < 8)
            throw new IllegalArgumentException("Mật khẩu cần ít nhất 8 ký tự");

        // Đăng nhập tìm theo (tên đăng nhập | số điện thoại) nên hai giá trị này không được trùng chéo nhau.
        if (accountRepository.existsByIdentifier(identifier) || nguoiDungRepository.existsBySoDienThoai(identifier)) {
            throw new IllegalArgumentException("Tên đăng nhập đã được sử dụng");
        }
        if (nguoiDungRepository.existsBySoDienThoai(phone)
                || nguoiDungRepository.existsBySoDienThoai(intlPhone)
                || accountRepository.existsByIdentifier(phone) || accountRepository.existsByIdentifier(intlPhone)) {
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
    public DoctorAccountResponse lock(UUID accountId, AccountPrincipal actor, String reason) {
        return changeStatus(accountId, AccountStatus.KHOA, actor, reason);
    }

    @Transactional
    public DoctorAccountResponse unlock(UUID accountId, AccountPrincipal actor, String reason) {
        return changeStatus(accountId, AccountStatus.HOAT_DONG, actor, reason);
    }

    private DoctorAccountResponse changeStatus(UUID accountId, AccountStatus target, AccountPrincipal actor, String reason) {
        Account account = accountRepository.findById(accountId)
                .filter(a -> a.getRole() == Role.BAC_SI)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản bác sĩ"));

        var doctor = bacSiRepository.lockById(account.getNguoiDung().getIdNguoiDung()).orElseThrow();
        checkDoctor(doctor);
        if (account.getId().equals(actor.getAccountId())) {
            throw new IllegalArgumentException("Không thể thay đổi trạng thái tài khoản của chính mình");
        }
        if (account.getStatus() != target) {
            if (target == AccountStatus.KHOA) {
                checkNoShifts(doctor);
                if (DOCTOR_ACTIVE.equals(doctor.getTrangThaiHanhNghe()))
                    doctor.setTrangThaiHanhNghe("Tạm ngưng do khóa tài khoản");
            } else if ("Tạm ngưng do khóa tài khoản".equals(doctor.getTrangThaiHanhNghe())) {
                doctor.setTrangThaiHanhNghe(DOCTOR_ACTIVE);
            }
            audit(accountId, target.name(), reason);
            account.setStatus(target);
            accountRepository.save(account);
        }
        return loadDetail(accountId);
    }

    private void audit(UUID id, String action, String reason) {
        if (reason == null || reason.isBlank() || reason.length() > 500)
            throw new IllegalArgumentException("Nhập lý do từ 1 đến 500 ký tự");
        var actor = scope.actor();
        String note = reason.strip().replaceAll("[\\p{Cntrl}\\p{Zl}\\p{Zp}]", " ");
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
            new org.springframework.transaction.support.TransactionSynchronization() {
                @Override public void afterCommit() {
                    org.slf4j.LoggerFactory.getLogger(DoctorAccountService.class)
                        .info("manager={} doctor={} action={} reason={}", actor, id, action, note);
                }
            });
    }

    @Transactional
    public DoctorAccountResponse move(UUID id, String station, String reason) {
        scope.check(station);
        var account = accountRepository.findById(id).filter(a -> a.getRole() == Role.BAC_SI)
                .orElseThrow(() -> new IllegalArgumentException("Tài khoản không hợp lệ"));
        var doctor = bacSiRepository.lockById(account.getNguoiDung().getIdNguoiDung()).orElseThrow();
        checkDoctor(doctor);
        if (station.equals(doctor.getMaTram())) throw new IllegalArgumentException("Hãy chọn trạm khác");
        checkNoShifts(doctor);
        audit(id, doctor.getMaTram() + " → " + station, reason);
        doctor.setMaTram(station);
        return loadDetail(id);
    }

    private static String localPhone(String raw) {
        return AccountUserDetailsService.toLocalPhone(raw.startsWith("84") ? "+" + raw : raw);
    }

    private void checkDoctor(BacSi doctor) {
        if (doctor.getMaTram() == null) scope.requireGlobal();
        else scope.check(doctor.getMaTram());
    }

    private void checkNoShifts(BacSi doctor) {
        if (Boolean.TRUE.equals(jdbc.queryForObject("""
                select exists(select 1 from "CAKHAM" where "idBacSi"=?
                    and "ngayKham"+"gioKetThuc" > now() at time zone 'Asia/Ho_Chi_Minh')
                """, Boolean.class, doctor.getIdNguoiDung())))
            throw new IllegalArgumentException("Bác sĩ còn ca chưa kết thúc. Hãy điều phối hoặc đổi người phụ trách ca trước khi khóa hay chuyển trạm.");
    }

    @Transactional
    public DoctorAccountResponse update(UUID id, UpdateDoctorAccountRequest request) {
        var account = accountRepository.findById(id).filter(a -> a.getRole() == Role.BAC_SI)
                .orElseThrow(() -> new IllegalArgumentException("Tài khoản bác sĩ không hợp lệ"));
        var person = account.getNguoiDung();
        var doctor = bacSiRepository.lockById(person.getIdNguoiDung()).orElseThrow();
        checkDoctor(doctor);
        String station = request.maTram().strip();
        scope.check(station);
        String phone = localPhone(request.phoneNumber());
        String alt = AccountUserDetailsService.toIntlPhone(phone);
        if (Boolean.TRUE.equals(jdbc.queryForObject("""
                select exists(select 1 from "TAIKHOAN" a left join "NGUOIDUNG" n using ("idTaiKhoan")
                    where a."idTaiKhoan"<>? and (a."tenDangNhap" in (?,?) or n."soDienThoai" in (?,?)))
                """, Boolean.class, id,phone,alt,phone,alt)))
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        String cert = request.soChungChi().strip();
        if (!cert.equals(doctor.getSoChungChi()) && bacSiRepository.existsBySoChungChi(cert))
            throw new IllegalArgumentException("Số chứng chỉ hành nghề đã tồn tại");
        if (!station.equals(doctor.getMaTram())) {
            checkNoShifts(doctor);
            audit(id, doctor.getMaTram() + " → " + station, request.reason());
            doctor.setMaTram(station);
        }
        person.setHoTen(request.fullName().strip());
        person.setNgaySinh(request.ngaySinh());
        person.setGioiTinh(request.gioiTinh());
        person.setSoDienThoai(phone);
        doctor.setChuyenKhoa(request.chuyenKhoa().strip());
        doctor.setSoChungChi(cert);
        return loadDetail(id);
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
