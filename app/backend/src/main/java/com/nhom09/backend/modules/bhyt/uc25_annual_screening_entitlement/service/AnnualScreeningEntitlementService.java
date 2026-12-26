package com.nhom09.backend.modules.bhyt.uc25_annual_screening_entitlement.service;

import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

/** UC25: enforce one free standard screening entitlement per citizen per calendar year. */
@Service
public class AnnualScreeningEntitlementService {
    private static final List<String> ACTIVE_STATUSES = List.of("DA_DAT", "DA_TIEP_NHAN", "DA_KHAM");

    private final PhieuDangKyRepository bookings;
    private final CaKhamRepository shifts;

    public AnnualScreeningEntitlementService(PhieuDangKyRepository bookings, CaKhamRepository shifts) {
        this.bookings = bookings;
        this.shifts = shifts;
    }

    public boolean hasAvailable(UUID citizenId, int bookingYear, String ignoredBookingCode) {
        List<PhieuDangKy> citizenBookings = bookings.findByIdNguoiDanOrderByNgayTaoDesc(citizenId);
        List<UUID> shiftIds = citizenBookings.stream().map(PhieuDangKy::getIdCaKham)
                .filter(Objects::nonNull).distinct().toList();
        Map<UUID, CaKham> shiftById = shifts.findAllById(shiftIds).stream()
                .collect(Collectors.toMap(CaKham::getIdCaKham, shift -> shift));

        boolean alreadyReservedOrUsed = citizenBookings.stream()
                .filter(booking -> !Objects.equals(booking.getMaPhieuDK(), ignoredBookingCode))
                // The explicit flag marks free screening appointments; regular exams do not use this annual entitlement.
                .filter(PhieuDangKy::isLaKhamMienPhi)
                .filter(booking -> ACTIVE_STATUSES.contains(booking.getTrangThai()))
                .map(booking -> shiftById.get(booking.getIdCaKham()))
                .filter(Objects::nonNull)
                .anyMatch(shift -> shift.getNgayKham() != null && shift.getNgayKham().getYear() == bookingYear);

        return !alreadyReservedOrUsed;
    }

    public void requireAvailable(UUID citizenId, int bookingYear, String ignoredBookingCode) {
        if (!hasAvailable(citizenId, bookingYear, ignoredBookingCode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn đã sử dụng hoặc đang giữ lượt khám sàng lọc miễn phí trong năm " + bookingYear + " (BR-02/UC25).");
        }
    }
}
