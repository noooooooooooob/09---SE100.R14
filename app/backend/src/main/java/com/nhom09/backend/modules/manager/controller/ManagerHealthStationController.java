package com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.controller;

import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;

/**
 * Danh sách trạm y tế cho ô chọn "Trạm y tế" ở trang quản lý tài khoản bác sĩ (UC17).
 * Tên class cố ý khác HealthStationController có sẵn để không trùng tên bean.
 * Nếu dự án dùng phân quyền theo vai trò, sao chép annotation (@PreAuthorize...)
 * từ controller /api/v1/manager/doctor-accounts sang đây.
 */
@RestController
@RequestMapping("/api/v1/manager/health-stations")
public class ManagerHealthStationController {
    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;


    /** id = maTram, name = tenTram: khớp interface HealthStation ở frontend. */
    public record StationItem(String id, String name) {
    }

    private final TramYTeRepository tramYTeRepository;

    public ManagerHealthStationController(TramYTeRepository tramYTeRepository) {
        this.tramYTeRepository = tramYTeRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<StationItem> list() {
        return tramYTeRepository.findAll().stream().filter(t -> scope.stations().contains(t.getMaTram()))
                .map(t -> new StationItem(
                        t.getMaTram(),
                        t.getTenTram() != null && !t.getTenTram().isBlank() ? t.getTenTram() : t.getMaTram()))
                .sorted(Comparator.comparing(StationItem::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }
}
