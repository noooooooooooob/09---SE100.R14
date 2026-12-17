package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.service;

import com.nhom09.backend.common.model.ScreeningTargetGroups;
import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto.SaveScreeningPackageRequest;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto.ScreeningPackageResponse;
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.repository.ScreeningPackageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Quản lý gói khám sàng lọc: xem, tạo, sửa, ngừng áp dụng / áp dụng lại.
 * Giá trị trangThai phải là "Đang áp dụng" thì phần người dân (CatalogEligibility) mới hiển thị gói.
 * Độ tuổi được chuẩn hóa về dạng CatalogEligibility.ageMatches đọc được
 * ("18-59", ">= 60", "< 18"...), nếu không gói sẽ bị coi là không phù hợp với mọi người.
 */
@Service
public class ScreeningPackageService {
    private static final String ACTIVE = "Đang áp dụng";
    private static final String INACTIVE = "Ngừng áp dụng";
    private static final String ACTIVE_NORMALIZED = "DANG AP DUNG";

    private static final Pattern CODE = Pattern.compile("^G(\\d+)$", Pattern.CASE_INSENSITIVE);
    // \u2013 = –, \u2014 = —, \u2265 = ≥, \u2264 = ≤
    private static final Pattern AGE_RANGE = Pattern.compile("^(\\d{1,3})\\s*[-\u2013\u2014]\\s*(\\d{1,3})$");
    private static final Pattern AGE_COMPARE = Pattern.compile("^(>=|<=|>|<|\u2265|\u2264)\\s*(\\d{1,3})$");
    private static final Pattern AGE_EXACT = Pattern.compile("^\\d{1,3}$");
    private static final Pattern AGE_PLUS = Pattern.compile("^(\\d{1,3})\\s*\\+$");

    private final ScreeningPackageRepository repository;

    public ScreeningPackageService(ScreeningPackageRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ScreeningPackageResponse> search(String keyword) {
        return repository.search(toLikePattern(keyword)).stream()
                .map(ScreeningPackageService::toResponse)
                .toList();
    }

    @Transactional
    public ScreeningPackageResponse create(SaveScreeningPackageRequest request) {
        String name = request.name().trim();
        if (repository.existsByTenGoiIgnoreCase(name)) {
            throw new IllegalArgumentException("Tên gói khám đã tồn tại");
        }
        GoiKham goi = new GoiKham();
        goi.setMaGoi(nextCode());
        apply(goi, request, name);
        goi.setTrangThai(ACTIVE);
        return toResponse(repository.save(goi));
    }

    @Transactional
    public ScreeningPackageResponse update(String code, SaveScreeningPackageRequest request) {
        GoiKham goi = find(code);
        String name = request.name().trim();
        if (repository.existsByTenGoiIgnoreCaseAndMaGoiNot(name, goi.getMaGoi())) {
            throw new IllegalArgumentException("Tên gói khám đã tồn tại");
        }
        apply(goi, request, name);
        return toResponse(repository.save(goi));
    }

    @Transactional
    public ScreeningPackageResponse deactivate(String code) {
        return setStatus(code, INACTIVE);
    }

    @Transactional
    public ScreeningPackageResponse activate(String code) {
        return setStatus(code, ACTIVE);
    }

    private ScreeningPackageResponse setStatus(String code, String status) {
        GoiKham goi = find(code);
        goi.setTrangThai(status);
        return toResponse(repository.save(goi));
    }

    private GoiKham find(String code) {
        return repository.findById(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy gói khám"));
    }

    private static void apply(GoiKham goi, SaveScreeningPackageRequest r, String name) {
        goi.setTenGoi(name);
        goi.setDoTuoiApDung(canonicalAge(r.ageRange()));
        goi.setGioiTinhApDung(genderLabel(r.gender()));
        if (r.targetGroups() != null) {
            var groups = ScreeningTargetGroups.parse(r.targetGroups());
            goi.setNhomDoiTuongApDung(groups.isEmpty() ? null : String.join(";", groups));
        }
        goi.setChuKy(r.cycleMonths());
        goi.setDinhMucChiTra(r.coverageLimit());
    }

    /** G01, G02, ... lấy số lớn nhất hiện có cộng 1. */
    private String nextCode() {
        int max = 0;
        for (String c : repository.findAllCodes()) {
            Matcher m = CODE.matcher(c == null ? "" : c.trim());
            if (m.matches()) {
                max = Math.max(max, Integer.parseInt(m.group(1)));
            }
        }
        int n = max + 1;
        String code;
        do {
            code = String.format("G%02d", n++);
        } while (repository.existsById(code));
        return code;
    }

    private static String canonicalAge(String raw) {
        if (!StringUtils.hasText(raw) || isUnrestricted(raw)) {
            return "Tất cả";
        }
        String v = raw.trim();
        Matcher m = AGE_RANGE.matcher(v);
        if (m.matches()) {
            int low = Integer.parseInt(m.group(1));
            int high = Integer.parseInt(m.group(2));
            if (low > high) {
                throw new IllegalArgumentException("Độ tuổi: số đầu phải nhỏ hơn hoặc bằng số sau");
            }
            return low + "-" + high;
        }
        m = AGE_COMPARE.matcher(v);
        if (m.matches()) {
            String op = m.group(1).replace("\u2265", ">=").replace("\u2264", "<=");
            return op + " " + Integer.parseInt(m.group(2));
        }
        if (AGE_EXACT.matcher(v).matches()) {
            return String.valueOf(Integer.parseInt(v));
        }
        m = AGE_PLUS.matcher(v);
        if (m.matches()) {
            return Integer.parseInt(m.group(1)) + "+";
        }
        throw new IllegalArgumentException(
                "Độ tuổi áp dụng không hợp lệ. Ví dụ: 18-59, >= 60, < 18 hoặc để trống (tất cả)");
    }

    private static ScreeningPackageResponse toResponse(GoiKham g) {
        String age = g.getDoTuoiApDung();
        return new ScreeningPackageResponse(
                g.getMaGoi(),
                g.getTenGoi(),
                isUnrestricted(age) ? null : age.trim(),
                genderCode(g.getGioiTinhApDung()),
                ScreeningTargetGroups.parse(g.getNhomDoiTuongApDung()),
                g.getChuKy(),
                g.getDinhMucChiTra(),
                ACTIVE_NORMALIZED.equals(normalize(g.getTrangThai()))
        );
    }

    private static String genderLabel(String code) {
        return switch (code) {
            case "NAM" -> "Nam";
            case "NU" -> "Nữ";
            default -> "Tất cả";
        };
    }

    private static String genderCode(String stored) {
        return switch (normalize(stored)) {
            case "NAM", "MALE" -> "NAM";
            case "NU", "FEMALE" -> "NU";
            default -> "ALL";
        };
    }

    private static boolean isUnrestricted(String value) {
        return List.of("", "TAT CA", "MOI LUA TUOI", "ALL").contains(normalize(value));
    }

    private static String normalize(String value) {
        if (value == null) {
            return "";
        }
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd').replace('Đ', 'D')
                .toUpperCase(Locale.ROOT)
                .replace('_', ' ')
                .replaceAll("\\s+", " ")
                .trim();
    }

    /** Chữ thường, bọc %...%, escape % _ ! bằng '!' để ký tự đặc biệt không bị hiểu là wildcard. */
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
