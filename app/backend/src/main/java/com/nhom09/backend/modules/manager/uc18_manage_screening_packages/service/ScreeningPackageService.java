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

import static com.nhom09.backend.common.model.ScreeningTargetGroups.normalize;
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

    @org.springframework.beans.factory.annotation.Autowired
    private IndicationCatalog indicationCatalog;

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
        if (ACTIVE.equals(status) && indications(List.of(code)).getOrDefault(code,List.of()).isEmpty())
            throw new IllegalArgumentException("Cần lưu ít nhất một chỉ định trước khi áp dụng gói");
        goi.setTrangThai(status);
        return toResponse(repository.save(goi));
    }

    private void lockCatalog() {
        scope.requireGlobal();
        jdbc.execute("lock table \"GOIKHAM\" in share row exclusive mode");
    }

    public record Catalog(List<String> groups, List<String> indications, List<IndicationCatalog.Entry> services) {}

    @Transactional(readOnly = true)
    public Catalog catalog() {
        scope.stations();
        var groups = new java.util.LinkedHashSet<>(List.of("Người có công với cách mạng",
                "Hộ nghèo hoặc cận nghèo","Trẻ em dưới 6 tuổi","Người cao tuổi từ 60 tuổi",
                "Người khuyết tật","Đối tượng bảo trợ xã hội","Người dân thông thường"));
        jdbc.queryForList("""
            select distinct "nhomDoiTuongApDung" from "GOIKHAM" order by 1
            """, String.class).forEach(v -> groups.addAll(ScreeningTargetGroups.parse(v)));
        // Giữ trường indications cho các bản giao diện chỉ đọc tên.
        var services = indicationCatalog.entries().stream().filter(IndicationCatalog.Entry::active).toList();
        return new Catalog(List.copyOf(groups), services.stream().map(IndicationCatalog.Entry::name).toList(), services);
    }

    private ScreeningPackageResponse save(GoiKham goi, SaveScreeningPackageRequest request) {
        String code = goi.getMaGoi();
        var existing = indications(List.of(code)).getOrDefault(code,List.of());
        var items = request.indications() == null ? existing : request.indications();
        if (ACTIVE_NORMALIZED.equals(normalize(goi.getTrangThai())) && items.isEmpty())
            throw new IllegalArgumentException("Gói đang áp dụng cần ít nhất một chỉ định");
        var choices = catalog();
        if (!choices.groups().containsAll(ScreeningTargetGroups.parse(request.targetGroups())))
            throw new IllegalArgumentException("Chọn nhóm đối tượng trong danh mục");
        var services = indicationCatalog.entries();
        var validated = new java.util.ArrayList<Indication>();
        var unique = new java.util.HashSet<String>();
        var remaining = new java.util.HashMap<String,Indication>();
        existing.forEach(item -> remaining.put(item.id(), item));
        for (var item : items) {
            String name = item.name().strip();
            String key = normalize(name);
            var service = services.stream().filter(e -> normalize(e.name()).equals(key)).findFirst().orElse(null);
            if (item.serviceCode() != null && (service == null || !service.code().equals(item.serviceCode())))
                throw new IllegalArgumentException("Mã dịch vụ không khớp với tên chỉ định. Hãy tải lại danh mục.");
            if (!unique.add(key)) throw new IllegalArgumentException("Chỉ định bị trùng");
            var old = item.id() != null ? remaining.get(item.id()) : remaining.values().stream()
                    .filter(i -> normalize(i.name()).equals(key)).findFirst().orElse(null);
            if (item.id()!=null && (old==null || !normalize(old.name()).equals(key)))
                throw new IllegalArgumentException("Mã chỉ định không khớp với gói. Hãy tải lại danh sách.");
            if (old != null) {
                remaining.remove(old.id());
                validated.add(new Indication(old.name(), item.price(), item.mandatory(), old.id(), old.serviceCode()));
            } else {
                // Dịch vụ ngoài danh mục chỉ được giữ trên gói đã có.
                if (service == null || !service.active()) throw new IllegalArgumentException("Chọn chỉ định đang áp dụng trong danh mục");
                validated.add(new Indication(service.name(), item.price(), item.mandatory(), null, service.code()));
            }
        }

        apply(goi, request, request.name().trim());
        var saved = repository.saveAndFlush(goi);
        for (var item : validated) {
            if (item.id() != null) {
                jdbc.update("""
                    update "CHIDINHGOIKHAM" set "donGia"=?, "batBuoc"=?
                    where "maGoi"=? and "maChiDinh"=?
                    """, item.price(), item.mandatory(),code,item.id());
            } else {
                int restored = jdbc.update("""
                    update "CHIDINHGOIKHAM" set "donGia"=?, "batBuoc"=?, "dangApDung"=true
                    where "maChiDinh"=(select "maChiDinh" from "CHIDINHGOIKHAM"
                        where "maGoi"=? and lower(trim("tenChiDinh"))=lower(trim(?)) and not "dangApDung"
                        order by "maChiDinh" limit 1)
                    """, item.price(), item.mandatory(), code, item.name());
                if (restored == 0) {
                    jdbc.update("""
                        insert into "CHIDINHGOIKHAM" ("maChiDinh","maGoi","tenChiDinh","donGia","batBuoc")
                        values (?,?,?,?,?)
                        """,java.util.UUID.randomUUID().toString(),code,item.name(),item.price(),item.mandatory());
                }
            }
        }
        for (var id : remaining.keySet())
            jdbc.update("""
                    update "CHIDINHGOIKHAM" set "dangApDung"=false where "maGoi"=? and "maChiDinh"=?
                    """, code, id);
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
        var services = indicationCatalog.entries();
        new org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate(jdbc).query("""
            select "maGoi","tenChiDinh","donGia","batBuoc","maChiDinh" from "CHIDINHGOIKHAM"
            where "maGoi" in (:codes) and "dangApDung" order by "maGoi","tenChiDinh"
            """, java.util.Map.of("codes",codes), (org.springframework.jdbc.core.RowCallbackHandler) rs -> {
                String name = rs.getString(2);
                items.computeIfAbsent(rs.getString(1),k -> new java.util.ArrayList<>())
                    .add(new Indication(rs.getString(2),rs.getBigDecimal(3),rs.getBoolean(4),rs.getString(5),
                            services.stream().filter(e -> normalize(e.name()).equals(normalize(name))).map(IndicationCatalog.Entry::code).findFirst().orElse(null)));
            });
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
