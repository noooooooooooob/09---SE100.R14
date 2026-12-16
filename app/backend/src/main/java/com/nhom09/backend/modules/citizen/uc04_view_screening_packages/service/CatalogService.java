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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CatalogService {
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
                .map(item -> summary(item, byPackage.getOrDefault(item.getMaGoi(), List.of()))).toList());
    }
    public CatalogResponse.Detail detail(UUID userId, String code) {
        var profile = profile(userId);
        // Recheck eligibility on direct URLs; use the same response for unavailable and unknown codes.
        var item = packages.findById(code).filter(p -> CatalogEligibility.matches(p, profile))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Gói khám không tồn tại, đã ngừng áp dụng hoặc không phù hợp với hồ sơ của bạn"));
        var items = services.findByMaGoiInOrderByMaChiDinhAsc(List.of(code));
        return new CatalogResponse.Detail(summary(item, items), profile, items.stream()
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
    private CatalogResponse.Summary summary(GoiKham item, List<ChiDinhGoiKham> instructions) {
        return new CatalogResponse.Summary(item.getMaGoi(), item.getTenGoi(),
                CatalogEligibility.unrestricted(item.getDoTuoiApDung()) ? null : item.getDoTuoiApDung(),
                CatalogEligibility.gender(item.getGioiTinhApDung()),
                CatalogEligibility.groups(item.getNhomDoiTuongApDung()), item.getChuKy(), item.getDinhMucChiTra(),
                instructions.size(), instructions.stream().map(ChiDinhGoiKham::getTenChiDinh).limit(3).toList());
    }
}
