package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.dto.response.CatalogResponse;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.PackageServiceRepository;

import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.model.entity.ChiDinhGoiKham;
import com.nhom09.backend.common.model.entity.GoiKham;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CatalogService {
    private static final DateTimeFormatter DATE_LABEL = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private final CatalogRepository packages;
    private final PackageServiceRepository services;
    private final NguoiDungRepository users;
    private final NguoiDanRepository citizens;

    public CatalogService(CatalogRepository packages, PackageServiceRepository services,
                          NguoiDungRepository users, NguoiDanRepository citizens) {
        this.packages = packages; this.services = services; this.users = users; this.citizens = citizens;
    }
    public CatalogResponse list(UUID userId) {
        var profile = profile(userId);
        var eligible = packages.findAll(Sort.by("tenGoi", "maGoi")).stream()
                .filter(item -> CatalogEligibility.matches(item, profile)).toList();
        // Fetch instructions once for the eligible packages, avoiding an N+1 query.
        Map<String, List<ChiDinhGoiKham>> byPackage = eligible.isEmpty() ? Map.of()
                : services.findByMaGoiInOrderByMaChiDinhAsc(eligible.stream().map(GoiKham::getMaGoi).toList())
                .stream().collect(Collectors.groupingBy(ChiDinhGoiKham::getMaGoi));
        return new CatalogResponse(profile, eligible.stream()
                .map(item -> summary(userId, item, byPackage.getOrDefault(item.getMaGoi(), List.of()))).toList());
    }
    public CatalogResponse.Detail detail(UUID userId, String code) {
        var profile = profile(userId);
        // Recheck eligibility on direct URLs; use the same response for unavailable and unknown codes.
        var item = packages.findById(code).filter(p -> CatalogEligibility.matches(p, profile))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Gói khám không tồn tại, đã ngừng áp dụng hoặc không phù hợp với hồ sơ của bạn"));
        var items = services.findByMaGoiInOrderByMaChiDinhAsc(List.of(code));
        return new CatalogResponse.Detail(summary(userId, item, items), profile, items.stream()
                .map(s -> new CatalogResponse.ServiceItem(s.getMaChiDinh(), s.getTenChiDinh(), s.getDonGia(), s.getBatBuoc())).toList());
    }
    private CatalogResponse.Profile profile(UUID id) {
        if (id == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa liên kết hồ sơ người dân");
        var user = users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Chưa có hồ sơ người dùng"));
        var citizen = citizens.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Chưa có hồ sơ người dân"));
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        Integer age = user.getNgaySinh() == null || user.getNgaySinh().isAfter(today) ? null : Period.between(user.getNgaySinh(), today).getYears();
        String gender = user.getGioiTinh() == null ? null : user.getGioiTinh().name();
        String group = citizen.getNhomDoiTuong() == null || citizen.getNhomDoiTuong().isBlank() ? null : citizen.getNhomDoiTuong().trim();
        List<String> missing = new ArrayList<>();
        if (age == null) missing.add("ngày sinh");
        if (gender == null) missing.add("giới tính");
        if (group == null) missing.add("nhóm đối tượng");
        return new CatalogResponse.Profile(age, gender, group, missing);
    }
    public void requireCycleAvailable(UUID userId, String packageCode) {
        requireCycleAvailable(userId, packageCode, null);
    }

    public void requireCycleAvailable(UUID userId, String packageCode, String excludeBookingCode) {
        CatalogResponse.Summary summary = summary(userId, packages.findById(packageCode)
                .filter(item -> CatalogEligibility.matches(item, profile(userId)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Gói khám không tồn tại, đã ngừng áp dụng hoặc không phù hợp với hồ sơ của bạn")),
                services.findByMaGoiInOrderByMaChiDinhAsc(List.of(packageCode)));
        if (packages.countActiveBookings(userId, packageCode, excludeBookingCode) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn đã có phiếu đặt lịch gói này đang chờ khám. Hãy hoàn tất hoặc hủy lịch hiện tại trước khi đặt lại.");
        }
        if (!summary.cycleAvailable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn có thể đăng ký lại gói này từ " + summary.nextAvailableDate().format(DATE_LABEL)
                            + " (còn " + remainingLabel(summary.monthsRemaining(), summary.daysRemaining()) + ").");
        }
    }

    private CatalogResponse.Summary summary(UUID userId, GoiKham item, List<ChiDinhGoiKham> instructions) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        LocalDate nextAvailable = null;
        int monthsRemaining = 0;
        int daysRemaining = 0;
        if (item.getChuKy() != null && item.getChuKy() > 0) {
            LocalDate lastExam = packages.findLatestCompletedExamDate(userId, item.getMaGoi());
            if (lastExam != null) {
                LocalDate eligibleFrom = lastExam.plusMonths(item.getChuKy());
                if (eligibleFrom.isAfter(today)) {
                    nextAvailable = eligibleFrom;
                    Period remaining = Period.between(today, eligibleFrom);
                    monthsRemaining = Math.toIntExact(remaining.toTotalMonths());
                    daysRemaining = remaining.getDays();
                }
            }
        }
        boolean bookingPending = packages.countActiveBookings(userId, item.getMaGoi(), null) > 0;
        return new CatalogResponse.Summary(item.getMaGoi(), item.getTenGoi(),
                CatalogEligibility.unrestricted(item.getDoTuoiApDung()) ? null : item.getDoTuoiApDung(),
                CatalogEligibility.gender(item.getGioiTinhApDung()),
                CatalogEligibility.groups(item.getNhomDoiTuongApDung()), item.getChuKy(), item.getDinhMucChiTra(),
                instructions.size(), instructions.stream().map(ChiDinhGoiKham::getTenChiDinh).limit(3).toList(),
                nextAvailable == null, bookingPending, nextAvailable, monthsRemaining, daysRemaining);
    }

    private static String remainingLabel(int months, int days) {
        if (months == 0) return days + " ngày";
        if (days == 0) return months + " tháng";
        return months + " tháng " + days + " ngày";
    }
}
