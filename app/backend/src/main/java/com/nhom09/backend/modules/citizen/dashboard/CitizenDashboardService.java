package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.PhieuKham;
import com.nhom09.backend.common.model.entity.SinhHieu;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import com.nhom09.backend.common.model.entity.TheBHYT;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class CitizenDashboardService {
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    // UC25/FR-12 quy định tối đa một lượt khám sàng lọc miễn phí mỗi năm dương lịch.
    private static final int ANNUAL_FREE_SCREENING_LIMIT = 1;

    private final NguoiDanRepository citizens;
    private final SoSucKhoeRepository healthRecords;
    private final CitizenRegistrationRepository registrations;
    private final CitizenScheduleRepository schedules;
    private final CitizenClinicRepository clinics;
    private final CatalogRepository packages;
    private final CitizenExamRepository exams;
    private final CitizenVitalsRepository vitals;
    private final CitizenInsuranceRepository insuranceCards;

    public CitizenDashboardService(
            NguoiDanRepository citizens,
            SoSucKhoeRepository healthRecords,
            CitizenRegistrationRepository registrations,
            CitizenScheduleRepository schedules,
            CitizenClinicRepository clinics,
            CatalogRepository packages,
            CitizenExamRepository exams,
            CitizenVitalsRepository vitals,
            CitizenInsuranceRepository insuranceCards
    ) {
        this.citizens = citizens;
        this.healthRecords = healthRecords;
        this.registrations = registrations;
        this.schedules = schedules;
        this.clinics = clinics;
        this.packages = packages;
        this.exams = exams;
        this.vitals = vitals;
        this.insuranceCards = insuranceCards;
    }

    public CitizenDashboardResponse getDashboard(UUID citizenId, String fullName, String phoneNumber) {
        if (citizenId == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa liên kết hồ sơ người dân");
        }

        NguoiDan citizen = citizens.findById(citizenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Chưa có hồ sơ người dân"));
        SoSucKhoe record = healthRecords.findByIdNguoiDan(citizenId).orElse(null);
        List<PhieuKham> allExams = record == null
                ? List.of()
                : exams.findByMaSoOrderByNgayKhamDesc(record.getMaSo());

        LocalDate today = LocalDate.now(BUSINESS_ZONE);
        int currentYear = today.getYear();
        // Đếm hồ sơ khám đã hoàn tất trong dữ liệu ứng dụng; đối soát quyền lợi liên cơ sở vẫn do BHYT xác nhận.
        List<PhieuDangKy> citizenBookings = registrations.findByIdNguoiDan(citizenId);
        Map<String, PhieuDangKy> freeScreeningBookingsByCode = citizenBookings.stream()
                .filter(PhieuDangKy::isLaKhamMienPhi)
                .collect(Collectors.toMap(PhieuDangKy::getMaPhieuDK, Function.identity(), (first, ignored) -> first));
        Set<String> completedScreeningCodes = allExams.stream()
                .filter(this::isCompletedExam)
                .filter(exam -> isInCalendarYear(exam.getNgayKham(), currentYear))
                .map(PhieuKham::getMaPhieuDK)
                .filter(freeScreeningBookingsByCode::containsKey)
                .collect(Collectors.toSet());
        Set<String> reservedScreeningCodes = freeScreeningBookingsInYear(citizenBookings, currentYear);
        reservedScreeningCodes.removeAll(completedScreeningCodes);
        int completedThisYear = completedScreeningCodes.size();
        int reservedThisYear = reservedScreeningCodes.size();
        int remainingThisYear = Math.max(0,
                ANNUAL_FREE_SCREENING_LIMIT - completedThisYear - reservedThisYear);

        CitizenDashboardResponse.ContactSummary contact = contactSummary(citizen, phoneNumber);
        CitizenDashboardResponse.ScreeningSummary screening = new CitizenDashboardResponse.ScreeningSummary(
                currentYear,
                ANNUAL_FREE_SCREENING_LIMIT,
                completedThisYear,
                reservedThisYear,
                remainingThisYear,
                insuranceStatus(citizenId, today)
        );

        CitizenDashboardResponse.LatestExamSummary latestExam = latestExam(allExams);
        CitizenDashboardResponse.AppointmentSummary appointment = upcomingAppointment(citizenId, today);

        // Chỉ trả mã đã che thông tin định danh; dashboard không cần gửi CCCD đầy đủ xuống trình duyệt.
        return new CitizenDashboardResponse(
                fullName,
                maskIdentifier(citizen.getCccd()),
                record == null ? null : maskHealthRecordCode(record.getMaSo()),
                record == null ? null : record.getNgayCapNhat(),
                contact,
                screening,
                latestExam,
                appointment
        );
    }

    private Set<String> freeScreeningBookingsInYear(List<PhieuDangKy> bookings, int year) {
        List<PhieuDangKy> activeFreeBookings = bookings.stream()
                .filter(PhieuDangKy::isLaKhamMienPhi)
                .filter(this::isAnnualEntitlementHeld)
                .filter(booking -> booking.getIdCaKham() != null)
                .toList();
        if (activeFreeBookings.isEmpty()) return new HashSet<>();

        Set<UUID> shiftIds = activeFreeBookings.stream().map(PhieuDangKy::getIdCaKham).collect(Collectors.toSet());
        Set<UUID> shiftsInYear = schedules.findByIdCaKhamIn(shiftIds).stream()
                .filter(shift -> shift.getNgayKham() != null && shift.getNgayKham().getYear() == year)
                .map(CaKham::getIdCaKham)
                .collect(Collectors.toSet());
        return activeFreeBookings.stream()
                .filter(booking -> shiftsInYear.contains(booking.getIdCaKham()))
                .map(PhieuDangKy::getMaPhieuDK)
                .collect(Collectors.toCollection(HashSet::new));
    }

    private boolean isAnnualEntitlementHeld(PhieuDangKy booking) {
        return List.of("DA DAT", "DA TIEP NHAN", "DA KHAM", "DA XAC NHAN", "CHO XAC NHAN",
                "BOOKED", "CONFIRMED", "PENDING").contains(normalize(booking.getTrangThai()));
    }

    private CitizenDashboardResponse.ContactSummary contactSummary(NguoiDan citizen, String phoneNumber) {
        // Số điện thoại đã có trong hồ sơ không đồng nghĩa với việc đã xác thực qua OTP.
        // Màn tổng quan chỉ báo dữ liệu đã cập nhật để tránh khẳng định một quy trình chưa có.
        boolean hasPhone = phoneNumber != null && !phoneNumber.isBlank();
        boolean hasAddress = citizen.getDiaChiThuongTru() != null && !citizen.getDiaChiThuongTru().isBlank();
        return new CitizenDashboardResponse.ContactSummary(hasPhone && hasAddress, hasPhone, hasAddress);
    }

    private CitizenDashboardResponse.LatestExamSummary latestExam(List<PhieuKham> allExams) {
        List<PhieuKham> completed = allExams.stream()
                .filter(this::isCompletedExam)
                .sorted(Comparator.comparing(PhieuKham::getNgayKham,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
        if (completed.isEmpty()) return null;

        Collection<String> examCodes = completed.stream().map(PhieuKham::getMaPhieuKham).toList();
        Map<String, SinhHieu> vitalByExam = vitals.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.toMap(SinhHieu::getMaPhieuKham, Function.identity(), (first, ignored) -> first));

        for (PhieuKham exam : completed) {
            SinhHieu vital = vitalByExam.get(exam.getMaPhieuKham());
            BigDecimal bmi = calculateBmi(vital);
            if (bmi != null) {
                return new CitizenDashboardResponse.LatestExamSummary(
                        bmi, exam.getNgayKham(), exam.getMucNguyCoXacNhan());
            }
        }
        PhieuKham latest = completed.getFirst();
        return new CitizenDashboardResponse.LatestExamSummary(null, latest.getNgayKham(), latest.getMucNguyCoXacNhan());
    }

    private CitizenDashboardResponse.AppointmentSummary upcomingAppointment(UUID citizenId, LocalDate today) {
        List<PhieuDangKy> citizenBookings = registrations.findByIdNguoiDan(citizenId).stream()
                .filter(this::isActiveBooking)
                .filter(booking -> booking.getIdCaKham() != null)
                .toList();
        if (citizenBookings.isEmpty()) return null;

        Map<UUID, CaKham> slotById = schedules.findByIdCaKhamIn(
                        citizenBookings.stream().map(PhieuDangKy::getIdCaKham).distinct().toList())
                .stream().collect(Collectors.toMap(CaKham::getIdCaKham, Function.identity()));

        List<BookingWithSlot> candidates = citizenBookings.stream()
                .map(booking -> new BookingWithSlot(booking, slotById.get(booking.getIdCaKham())))
                .filter(candidate -> candidate.slot() != null
                        && candidate.slot().getNgayKham() != null
                        && !candidate.slot().getNgayKham().isBefore(today))
                .sorted(Comparator.comparing((BookingWithSlot item) -> item.slot().getNgayKham())
                        .thenComparing(item -> item.slot().getGioBatDau(), Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        if (candidates.isEmpty()) return null;

        // Lịch hẹn có tối đa một suất đang hiệu lực theo đặc tả; nếu dữ liệu cũ có nhiều suất, lấy lịch gần nhất.
        BookingWithSlot candidate = candidates.getFirst();
        PhieuDangKy booking = candidate.booking();
        CaKham slot = candidate.slot();
        Map<String, String> packageNames = packages.findAllById(citizenBookings.stream()
                        .map(PhieuDangKy::getMaGoi).filter(code -> code != null && !code.isBlank()).distinct().toList())
                .stream().collect(Collectors.toMap(GoiKham::getMaGoi, item -> item.getTenGoi() == null ? "" : item.getTenGoi()));
        Map<String, TramYTe> clinicByCode = clinics.findAllById(citizenBookings.stream()
                        .map(item -> slotById.get(item.getIdCaKham()))
                        .filter(item -> item != null && item.getMaTram() != null)
                        .map(CaKham::getMaTram).distinct().toList())
                .stream().collect(Collectors.toMap(TramYTe::getMaTram, Function.identity()));
        TramYTe clinic = slot.getMaTram() == null ? null : clinicByCode.get(slot.getMaTram());

        return new CitizenDashboardResponse.AppointmentSummary(
                booking.getMaPhieuDK(),
                packageNames.getOrDefault(booking.getMaGoi(), "Gói khám sàng lọc"),
                slot.getNgayKham(),
                slot.getGioBatDau(),
                slot.getGioKetThuc(),
                clinic == null || clinic.getTenTram() == null ? "Trạm y tế" : clinic.getTenTram(),
                bookingStatusLabel(booking.getTrangThai()),
                booking.getMaQRHenKham() != null && !booking.getMaQRHenKham().isBlank()
        );
    }

    private String insuranceStatus(UUID citizenId, LocalDate today) {
        List<TheBHYT> cards = insuranceCards.findByIdNguoiDan(citizenId);
        if (cards.isEmpty()) return "NO_CARD";

        TheBHYT card = cards.stream()
                .max(Comparator.comparing(TheBHYT::getNgayHetHan,
                        Comparator.nullsFirst(Comparator.naturalOrder())))
                .orElseThrow();
        String status = normalize(card.getTrangThaiDoiSoat());
        if (List.of("KHONG HOP LE", "INVALID").contains(status)) return "INVALID";
        if (List.of("HET HAN", "DA HET HAN", "EXPIRED").contains(status)) return "EXPIRED";
        if (card.getNgayHetHan() != null && card.getNgayHetHan().isBefore(today)) return "EXPIRED";
        if (card.getNgayHetHan() == null) return "NOT_CHECKED";
        if (List.of("HOP LE", "DA DOI SOAT HOP LE", "VALID").contains(status)) return "VALID";
        return "NOT_CHECKED";
    }

    private boolean isCompletedExam(PhieuKham exam) {
        return List.of("HOAN TAT", "DA KHAM", "COMPLETED").contains(normalize(exam.getTrangThai()));
    }

    private boolean isActiveBooking(PhieuDangKy booking) {
        return List.of("DA DAT", "DA XAC NHAN", "CHO XAC NHAN", "BOOKED", "CONFIRMED", "PENDING")
                .contains(normalize(booking.getTrangThai()));
    }

    private boolean isInCalendarYear(OffsetDateTime dateTime, int year) {
        return dateTime != null && dateTime.atZoneSameInstant(BUSINESS_ZONE).getYear() == year;
    }

    private BigDecimal calculateBmi(SinhHieu vital) {
        if (vital == null) return null;
        if (vital.getBmi() != null) return vital.getBmi();
        if (vital.getCanNangKg() == null || vital.getChieuCaoCM() == null
                || vital.getCanNangKg().signum() <= 0 || vital.getChieuCaoCM().signum() <= 0) {
            return null;
        }

        // Một số phiếu cũ có chiều cao/cân nặng nhưng chưa lưu BMI; chỉ tính cho phần hiển thị.
        BigDecimal heightInMeters = vital.getChieuCaoCM().movePointLeft(2);
        return vital.getCanNangKg().divide(heightInMeters.multiply(heightInMeters), 1, RoundingMode.HALF_UP);
    }

    private String bookingStatusLabel(String status) {
        return switch (normalize(status)) {
            case "DA DAT", "BOOKED" -> "Đã đặt";
            case "CHO XAC NHAN", "PENDING" -> "Chờ xác nhận";
            default -> "Đã xác nhận";
        };
    }

    private String maskHealthRecordCode(String code) {
        if (code == null || code.isBlank()) return null;
        int separator = code.indexOf('-');
        if (separator < 0) return maskIdentifier(code);
        return code.substring(0, separator + 1) + maskIdentifier(code.substring(separator + 1));
    }

    private String maskIdentifier(String value) {
        if (value == null || value.isBlank()) return null;
        int visibleDigits = Math.min(4, value.length());
        return "•".repeat(Math.max(4, value.length() - visibleDigits)) + value.substring(value.length() - visibleDigits);
    }

    private String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toUpperCase(Locale.ROOT)
                .replace('_', ' ')
                .replaceAll("\\s+", " ")
                .trim();
    }

    private record BookingWithSlot(PhieuDangKy booking, CaKham slot) {}
}
