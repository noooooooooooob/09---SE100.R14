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
import com.nhom09.backend.modules.manager.uc18_manage_screening_packages.dto.SaveScreeningPackageRequest.Indication;
import java.util.regex.Pattern;

/**
 * Quản lý gói khám sàng lọc: xem, tạo, sửa, ngừng áp dụng / áp dụng lại.
 * Giá trị trangThai phải là "Đang áp dụng" thì phần người dân (CatalogEligibility) mới hiển thị gói.
 * Độ tuổi được chuẩn hóa về dạng CatalogEligibility.ageMatches đọc được
 * ("18-59", ">= 60", "< 18"...), nếu không gói sẽ bị coi là không phù hợp với mọi người.
 */
@Service
public class ScreeningPackageService {
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;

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
        scope.stations();
        var packages = repository.search(toLikePattern(keyword));
        if (packages.isEmpty()) return List.of();
        var items = indications(packages.stream().map(GoiKham::getMaGoi).toList());
        return packages.stream()
                .map(g -> toResponse(g,items.getOrDefault(g.getMaGoi(),List.of())))
                .toList();
    }

    @Transactional
    public ScreeningPackageResponse create(SaveScreeningPackageRequest request) {
        lockCatalog();
        String name = request.name().trim();
        if (repository.existsByTenGoiIgnoreCase(name)) {
            throw new IllegalArgumentException("Tên gói khám đã tồn tại");
        }
        GoiKham goi = new GoiKham();
        String code = request.code() == null ? nextCode() : request.code();
        if (repository.findAllCodes().stream().anyMatch(code::equalsIgnoreCase))
            throw new IllegalArgumentException("Mã gói đã tồn tại");
        goi.setMaGoi(code);
        apply(goi, request, name);
        goi.setTrangThai(Boolean.FALSE.equals(request.active()) ? INACTIVE : ACTIVE);
        return save(goi, request);
    }

    @Transactional
    public ScreeningPackageResponse update(String code, SaveScreeningPackageRequest request) {
        lockCatalog();
        GoiKham goi = find(code);
        String name = request.name().trim();
        if (repository.existsByTenGoiIgnoreCaseAndMaGoiNot(name, goi.getMaGoi())) {
            throw new IllegalArgumentException("Tên gói khám đã tồn tại");
        }
        apply(goi, request, name);
        return save(goi, request);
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
        lockCatalog();
        GoiKham goi = find(code);
        goi.setTrangThai(status);
        return toResponse(repository.save(goi));
    }

    private void lockCatalog() {
        scope.requireGlobal();
        jdbc.execute("lock table \"GOIKHAM\" in share row exclusive mode");
    }

    private ScreeningPackageResponse save(GoiKham goi, SaveScreeningPackageRequest request) {
        var saved = repository.saveAndFlush(goi);
        if (request.indications() != null && !indications(List.of(saved.getMaGoi()))
                .getOrDefault(saved.getMaGoi(),List.of()).equals(request.indications())) {
            var unique = new java.util.HashSet<String>();
            jdbc.update("delete from \"CHIDINHGOIKHAM\" where \"maGoi\"=?", saved.getMaGoi());
            for (var item : request.indications()) {
                if (!unique.add(normalize(item.name()))) throw new IllegalArgumentException("Chỉ định bị trùng");
                jdbc.update("""
                    insert into "CHIDINHGOIKHAM" ("maChiDinh","maGoi","tenChiDinh","donGia","batBuoc")
                    values (?,?,?,?,?)
                    """, java.util.UUID.randomUUID().toString(), saved.getMaGoi(), item.name().trim(), item.price(), item.mandatory());
            }
        }
        return toResponse(saved);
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
            if (m.matches() && m.group(1).length() <= 8) {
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
        String v = normalize(raw).replace("TUOI","").trim().replaceAll("\\s+"," ").replaceFirst("^DUOI ", "< ")
                .replaceFirst("^TREN ", "> ").replace(" DEN ", "-").replace(" TRO LEN", "")
                .replaceFirst("^TU ([0-9]+)-", "$1-").replaceFirst("^TU ", ">= ");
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

    private java.util.Map<String,List<Indication>> indications(List<String> codes) {
        var items = new java.util.HashMap<String,List<Indication>>();
        new org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate(jdbc).query("""
            select "maGoi","tenChiDinh","donGia","batBuoc" from "CHIDINHGOIKHAM"
            where "maGoi" in (:codes) order by "maGoi","tenChiDinh"
            """, java.util.Map.of("codes",codes), (org.springframework.jdbc.core.RowCallbackHandler) rs ->
                items.computeIfAbsent(rs.getString(1),k -> new java.util.ArrayList<>())
                    .add(new Indication(rs.getString(2),rs.getBigDecimal(3),rs.getBoolean(4))));
        return items;
    }

    private ScreeningPackageResponse toResponse(GoiKham g) {
        return toResponse(g,indications(List.of(g.getMaGoi())).getOrDefault(g.getMaGoi(),List.of()));
    }

    private ScreeningPackageResponse toResponse(GoiKham g,List<Indication> items) {
        String age = g.getDoTuoiApDung();
        return new ScreeningPackageResponse(
                g.getMaGoi(),
                g.getTenGoi(),
                isUnrestricted(age) ? null : age.trim(),
                genderCode(g.getGioiTinhApDung()),
                ScreeningTargetGroups.parse(g.getNhomDoiTuongApDung()),
                g.getChuKy(),
                g.getDinhMucChiTra(),
                ACTIVE_NORMALIZED.equals(normalize(g.getTrangThai())),
                items
        );
    }

    private static String genderLabel(String code) {
        return switch (code) {
            case "NAM" -> "Nam";
            case "NU" -> "Nữ";
            case "KHAC" -> "Khác";
            case "NAM_NU" -> "Nam/Nữ";
            default -> "Tất cả";
        };
    }

    private static String genderCode(String stored) {
        return switch (normalize(stored)) {
            case "NAM", "MALE" -> "NAM";
            case "NU", "FEMALE" -> "NU";
            case "KHAC", "OTHER" -> "KHAC";
            case "NAM/NU", "NAM, NU", "NAM VA NU", "NAM NU" -> "NAM_NU";
            default -> isUnrestricted(stored) || "MOI DOI TUONG".equals(normalize(stored)) ? "ALL" : "UNKNOWN";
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
