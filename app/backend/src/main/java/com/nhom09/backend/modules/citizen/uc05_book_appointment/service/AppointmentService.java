package com.nhom09.backend.modules.citizen.uc05_book_appointment.service;

import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.ChiTieuKham;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.common.scheduling.DoctorCapacityService;
import com.nhom09.backend.common.scheduling.AppointmentQr;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentOptionsResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc06_cancel_reschedule_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.ChiTieuKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.service.CatalogService;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.bhyt.uc25_annual_screening_entitlement.service.AnnualScreeningEntitlementService;
import com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.service.BHYTReconciliationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.HashMap;
import java.time.ZoneId;
import java.text.Normalizer;
import java.util.regex.Pattern;

@Service
public class AppointmentService {

    private final PhieuDangKyRepository phieuDangKyRepository;
    private final CaKhamRepository caKhamRepository;
    private final ChiTieuKhamRepository chiTieuKhamRepository;
    private final TramYTeRepository tramYTeRepository;
    private final CatalogService catalogService;
    private final CatalogRepository catalogRepository;
    private final NguoiDanRepository nguoiDanRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final BHYTReconciliationService bhytReconciliationService;
    private final AnnualScreeningEntitlementService annualScreeningEntitlement;
    private final DoctorCapacityService capacity;
    private static final int MAX_DAILY_CAPACITY = 50;
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final Pattern YEAR_PATTERN = Pattern.compile("(?<!\\d)(19|20)\\d{2}(?!\\d)");

    public AppointmentService(
            PhieuDangKyRepository phieuDangKyRepository,
            CaKhamRepository caKhamRepository,
            ChiTieuKhamRepository chiTieuKhamRepository,
            TramYTeRepository tramYTeRepository,
            CatalogService catalogService,
            CatalogRepository catalogRepository,
            NguoiDanRepository nguoiDanRepository,
            NguoiDungRepository nguoiDungRepository,
            BHYTReconciliationService bhytReconciliationService,
            AnnualScreeningEntitlementService annualScreeningEntitlement,
            DoctorCapacityService capacity    ) {
        this.phieuDangKyRepository = phieuDangKyRepository;
        this.caKhamRepository = caKhamRepository;
        this.chiTieuKhamRepository = chiTieuKhamRepository;
        this.tramYTeRepository = tramYTeRepository;
        this.catalogService = catalogService;
        this.catalogRepository = catalogRepository;
        this.nguoiDanRepository = nguoiDanRepository;
        this.nguoiDungRepository = nguoiDungRepository;
        this.bhytReconciliationService = bhytReconciliationService;
        this.annualScreeningEntitlement = annualScreeningEntitlement;
        this.capacity = capacity;    }

    @Transactional(readOnly = true)
    public AppointmentOptionsResponse getOptions(UUID idNguoiDan, String packageCode, LocalDate fromDate) {
        return getOptions(idNguoiDan, packageCode, fromDate, null);
    }

    @Transactional(readOnly = true)
    public AppointmentOptionsResponse getOptions(UUID idNguoiDan, String packageCode, LocalDate fromDate,
                                                String excludeBookingCode) {
        catalogService.requireCycleAvailable(idNguoiDan, packageCode, excludeBookingCode);
        LocalDate from = fromDate == null ? LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")) : fromDate;
        ZoneId zone = ZoneId.of("Asia/Ho_Chi_Minh");
        LocalDate today = LocalDate.now(zone);
        LocalTime now = LocalTime.now(zone);
        if (from.isBefore(today)) from = today;
        List<CaKham> allFutureShifts = caKhamRepository.findByNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(from)
                .stream()
                .filter(shift -> !shift.getNgayKham().isEqual(today)
                        || shift.getGioBatDau() == null || !now.isAfter(shift.getGioBatDau()))
                .toList();
        List<UUID> doctorIds = allFutureShifts.stream().map(CaKham::getIdBacSi)
                .filter(Objects::nonNull).distinct().toList();
        Map<UUID, String> doctorNames = new HashMap<>();
        for (NguoiDung person : nguoiDungRepository.findAllById(doctorIds)) {
            doctorNames.put(person.getIdNguoiDung(), person.getHoTen());
        }
        Map<String, Integer> doctorDayLoads = new HashMap<>();
        for (CaKham shift : allFutureShifts) {
            if (shift.getIdBacSi() != null && shift.getNgayKham() != null) {
                String key = shift.getIdBacSi() + ":" + shift.getNgayKham();
                doctorDayLoads.merge(key, shift.getSoLuotDaDat() == null ? 0 : shift.getSoLuotDaDat(), Integer::sum);
            }
        }
        List<AppointmentOptionsResponse.Clinic> clinicOptions = tramYTeRepository.findAll().stream()
                .map(clinic -> new AppointmentOptionsResponse.Clinic(clinic.getMaTram(), clinic.getTenTram(), clinic.getDiaChi(), clinic.getKhuVuc()))
                .toList();
        boolean preserveFreeType = excludeBookingCode == null || phieuDangKyRepository
                .findByMaPhieuDKAndIdNguoiDan(excludeBookingCode, idNguoiDan)
                .map(PhieuDangKy::isLaKhamMienPhi)
                .orElse(false);
        Map<Integer, Boolean> freeEntitlementByYear = new HashMap<>();
        List<AppointmentOptionsResponse.Shift> shiftOptions = allFutureShifts.stream().map(shift -> {
            int slotLeft = Math.max(0, MAX_DAILY_CAPACITY - (shift.getSoLuotDaDat() == null ? 0 : shift.getSoLuotDaDat()));
            if (shift.getIdBacSi() != null && shift.getNgayKham() != null) {
                int dailyUsed = doctorDayLoads.getOrDefault(shift.getIdBacSi() + ":" + shift.getNgayKham(), 0);
                slotLeft = Math.min(slotLeft, Math.max(0, MAX_DAILY_CAPACITY - dailyUsed));
            }
            boolean laKhamMienPhi = preserveFreeType && shift.getNgayKham() != null && freeEntitlementByYear.computeIfAbsent(
                    shift.getNgayKham().getYear(), year -> annualScreeningEntitlement.hasAvailable(
                            idNguoiDan, year, excludeBookingCode));
            int quotaLeft = laKhamMienPhi ? applicableQuotas(shift).stream()
                    .mapToInt(this::remainingQuota)
                    .max().orElse(0) : 0;
            int remaining = laKhamMienPhi ? Math.min(slotLeft, quotaLeft) : slotLeft;
            return new AppointmentOptionsResponse.Shift(shift.getIdCaKham(), shift.getMaTram(), shift.getNgayKham(),
                    shift.getGioBatDau(), shift.getGioKetThuc(), shift.getIdBacSi() == null ? null : shift.getIdBacSi().toString(),
                    shift.getIdBacSi() == null ? null : doctorNames.get(shift.getIdBacSi()), remaining, laKhamMienPhi);
        }).filter(shift -> shift.remainingSeats() > 0).toList();
        return new AppointmentOptionsResponse(clinicOptions, shiftOptions);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getMyAppointments(UUID idNguoiDan) {
        return phieuDangKyRepository.findByIdNguoiDanOrderByNgayTaoDesc(idNguoiDan)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(UUID idNguoiDan, CreateAppointmentRequest req) {
        CaKham caKham = caKhamRepository.lockById(req.shiftId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám."));
        nguoiDanRepository.lockById(idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Chưa có hồ sơ người dân"));
        catalogService.requireCycleAvailable(idNguoiDan, req.packageCode());

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        if (caKham.getNgayKham() == null || caKham.getNgayKham().isBefore(today)
                || (caKham.getNgayKham().isEqual(today) && caKham.getGioBatDau() != null
                && LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")).toLocalTime().isAfter(caKham.getGioBatDau()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khung giờ đã qua. Vui lòng chọn lịch khác.");
        }
        boolean laKhamMienPhi = annualScreeningEntitlement.hasAvailable(
                idNguoiDan, caKham.getNgayKham().getYear(), null);
        bhytReconciliationService.requireReconciled(idNguoiDan, caKham.getNgayKham());

        int currentShiftCount = caKham.getSoLuotDaDat() != null ? caKham.getSoLuotDaDat() : 0;
        // UC20: giới hạn tính theo tổng lượt của bác sĩ trong ngày (tối đa 50, quản lý có thể đặt thấp hơn).
        capacity.assertCanBook(caKham.getIdBacSi(), caKham.getNgayKham(), 1,
                "Bác sĩ đã đủ số lượt khám trong ngày. Vui lòng chọn khung giờ hoặc ngày khác.");

        if (currentShiftCount >= MAX_DAILY_CAPACITY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ca khám đã đầy chỉ tiêu (tối đa 50 lượt).");
        }

        ChiTieuKham chiTieu = null;
        if (laKhamMienPhi) {
            chiTieu = applicableQuotas(caKham).stream()
                    .filter(ct -> remainingQuota(ct) > 0)
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Trạm y tế đã hết chỉ tiêu khám miễn phí trong thời gian đã chọn."
                    ));
            chiTieu.setSoLuongDaDat(used(chiTieu) + 1);
            chiTieuKhamRepository.save(chiTieu);
        }

        caKham.setSoLuotDaDat(currentShiftCount + 1);
        caKhamRepository.save(caKham);

        String code = "DK-" + today.getYear() + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        PhieuDangKy phieu = new PhieuDangKy();
        phieu.setMaPhieuDK(code);
        phieu.setIdNguoiDan(idNguoiDan);
        phieu.setMaGoi(req.packageCode());
        phieu.setIdCaKham(caKham.getIdCaKham());
        if (chiTieu != null) phieu.setMaChiTieu(chiTieu.getMaChiTieu());
        phieu.setLaKhamMienPhi(laKhamMienPhi);
        phieu.setMaQRHenKham(AppointmentQr.issue());
        phieu.setNgayTao(OffsetDateTime.now());
        phieu.setTrangThai("DA_DAT");

        return toResponse(phieuDangKyRepository.save(phieu));
    }

    @Transactional
    public AppointmentResponse cancelAppointment(UUID idNguoiDan, String code) {
        PhieuDangKy phieu = phieuDangKyRepository.lockOwnedBooking(code, idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu đăng ký."));

        if (!"DA_DAT".equals(phieu.getTrangThai())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ có thể hủy lịch ở trạng thái Đã đặt.");
        }

        CaKham caKham = caKhamRepository.lockById(phieu.getIdCaKham())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám."));

        if (calculateHoursRemaining(caKham) < 24) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ được phép hủy lịch trước giờ hẹn tối thiểu 24 giờ (BR-04)."
            );
        }

        phieu.setTrangThai("DA_HUY");
        phieu.setMaQRHenKham(null);
        // Keep the flag as an audit tag; DA_HUY means the reserved annual free turn is restored.

        int currentShiftCount = caKham.getSoLuotDaDat() != null ? caKham.getSoLuotDaDat() : 0;
        caKham.setSoLuotDaDat(Math.max(0, currentShiftCount - 1));
        caKhamRepository.save(caKham);

        if (phieu.getMaChiTieu() != null) {
            chiTieuKhamRepository.findById(phieu.getMaChiTieu()).ifPresent(ct -> {
                int used = ct.getSoLuongDaDat() != null ? ct.getSoLuongDaDat() : 0;
                ct.setSoLuongDaDat(Math.max(0, used - 1));
                chiTieuKhamRepository.save(ct);
            });
        }

        return toResponse(phieuDangKyRepository.save(phieu));
    }

    @Transactional
    public AppointmentResponse rescheduleAppointment(UUID idNguoiDan, String code, RescheduleAppointmentRequest req) {
        PhieuDangKy phieu = phieuDangKyRepository.lockOwnedBooking(code, idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu đăng ký."));

        if (!"DA_DAT".equals(phieu.getTrangThai())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ có thể dời lịch ở trạng thái Đã đặt.");
        }

        catalogService.requireCycleAvailable(idNguoiDan, phieu.getMaGoi(), phieu.getMaPhieuDK());

        List<CaKham> lockedShifts = caKhamRepository.lockByIds(List.of(phieu.getIdCaKham(), req.newShiftId()));
        CaKham oldShift = lockedShifts.stream().filter(shift -> shift.getIdCaKham().equals(phieu.getIdCaKham())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám cũ."));

        if (calculateHoursRemaining(oldShift) < 24) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ được phép dời lịch trước giờ hẹn tối thiểu 24 giờ (BR-04)."
            );
        }

        CaKham newShift = lockedShifts.stream().filter(shift -> shift.getIdCaKham().equals(req.newShiftId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám mới."));
        if (newShift.getIdCaKham().equals(oldShift.getIdCaKham())) return toResponse(phieu);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        if (newShift.getNgayKham() == null || newShift.getNgayKham().isBefore(today)
                || (newShift.getNgayKham().isEqual(today) && newShift.getGioBatDau() != null
                && LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")).toLocalTime().isAfter(newShift.getGioBatDau()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày khám mới không hợp lệ.");
        }
        if (phieu.isLaKhamMienPhi()) {
            annualScreeningEntitlement.requireAvailable(idNguoiDan, newShift.getNgayKham().getYear(), phieu.getMaPhieuDK());
        }

        int newShiftCount = newShift.getSoLuotDaDat() != null ? newShift.getSoLuotDaDat() : 0;
        // Dời trong cùng bác sĩ + cùng ngày thì tổng lượt trong ngày không đổi nên không cần kiểm tra lại.
        boolean sameDoctorDay = Objects.equals(oldShift.getIdBacSi(), newShift.getIdBacSi())
                && Objects.equals(oldShift.getNgayKham(), newShift.getNgayKham());
        if (!sameDoctorDay) {
            capacity.assertCanBook(newShift.getIdBacSi(), newShift.getNgayKham(), 1,
                    "Bác sĩ của khung giờ mới đã đủ số lượt khám trong ngày.");
        }
        if (newShift.getIdBacSi() != null) {
            int dailyBooked = caKhamRepository.findByNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(newShift.getNgayKham()).stream()
                    .filter(slot -> newShift.getNgayKham().equals(slot.getNgayKham()) && newShift.getIdBacSi().equals(slot.getIdBacSi()))
                    .mapToInt(slot -> slot.getSoLuotDaDat() == null ? 0 : slot.getSoLuotDaDat()).sum();
            if (newShift.getNgayKham().equals(oldShift.getNgayKham())
                    && newShift.getIdBacSi().equals(oldShift.getIdBacSi())) dailyBooked = Math.max(0, dailyBooked - 1);
            if (dailyBooked >= MAX_DAILY_CAPACITY) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bác sĩ đã đủ giới hạn 50 lượt trong ngày.");
            }
        }

        if (phieu.isLaKhamMienPhi()) {
            List<ChiTieuKham> newApplicableQuotas = applicableQuotas(newShift);
            ChiTieuKham newChiTieu = newApplicableQuotas.stream()
                    .filter(ct -> Objects.equals(ct.getMaChiTieu(), phieu.getMaChiTieu()))
                    .findFirst()
                    .orElseGet(() -> newApplicableQuotas.stream()
                            .filter(ct -> remainingQuota(ct) > 0)
                            .findFirst()
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST,
                                    "Trạm hoặc kỳ khám mới đã hết chỉ tiêu."
                            )));

            if (phieu.getMaChiTieu() == null
                    || !newChiTieu.getMaChiTieu().equals(phieu.getMaChiTieu())) {
            if (phieu.getMaChiTieu() != null) {
                chiTieuKhamRepository.findById(phieu.getMaChiTieu()).ifPresent(oldCt -> {
                    int oldUsed = oldCt.getSoLuongDaDat() == null ? 0 : oldCt.getSoLuongDaDat();
                    oldCt.setSoLuongDaDat(Math.max(0, oldUsed - 1));
                    chiTieuKhamRepository.save(oldCt);
                });
            }
            int newUsed = newChiTieu.getSoLuongDaDat() == null ? 0 : newChiTieu.getSoLuongDaDat();
            newChiTieu.setSoLuongDaDat(newUsed + 1);
            chiTieuKhamRepository.save(newChiTieu);
            phieu.setMaChiTieu(newChiTieu.getMaChiTieu());
            }
        }
        int oldShiftCount = oldShift.getSoLuotDaDat() != null ? oldShift.getSoLuotDaDat() : 0;
        oldShift.setSoLuotDaDat(Math.max(0, oldShiftCount - 1));
        newShift.setSoLuotDaDat(newShiftCount + 1);
        caKhamRepository.save(oldShift);
        caKhamRepository.save(newShift);

        phieu.setIdCaKham(newShift.getIdCaKham());
        phieu.setMaQRHenKham(AppointmentQr.issue());

        return toResponse(phieuDangKyRepository.save(phieu));
    }

    private static int used(ChiTieuKham ct) {
        return ct.getSoLuongDaDat() != null ? ct.getSoLuongDaDat() : 0;
    }

    private static int max(ChiTieuKham ct) {
        return ct.getSoLuongToiDa() != null ? ct.getSoLuongToiDa() : 0;
    }

    /** Chỉ tiêu không có ngày (null) áp dụng mọi ngày; có ngày thì ngày khám phải nằm trong [từ ngày, đến ngày]. */
    private static boolean coversDate(ChiTieuKham ct, LocalDate date) {
        if (ct.getNgayBatDau() != null && (date == null || date.isBefore(ct.getNgayBatDau()))) return false;
        if (ct.getNgayKetThuc() != null && (date == null || date.isAfter(ct.getNgayKetThuc()))) return false;
        return true;
    }

    /** Chỉ tiêu còn chỗ của trạm trong ca khám, đúng khoảng ngày. */
    private ChiTieuKham pickQuota(CaKham shift, String errorMessage) {
        return chiTieuKhamRepository.findByMaTram(shift.getMaTram())
                .stream()
                .filter(ct -> coversDate(ct, shift.getNgayKham()))
                .filter(ct -> used(ct) < max(ct))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, errorMessage));
    }

    /** Giữ chỉ tiêu hiện tại nếu vẫn đúng trạm và ngày mới còn trong khoảng; ngược lại chuyển sang chỉ tiêu khác còn chỗ. */
    private void reassignQuotaIfNeeded(PhieuDangKy phieu, CaKham newShift) {
        ChiTieuKham current = phieu.getMaChiTieu() != null
                ? chiTieuKhamRepository.findById(phieu.getMaChiTieu()).orElse(null)
                : null;
        if (current != null
                && current.getMaTram() != null
                && current.getMaTram().equals(newShift.getMaTram())
                && coversDate(current, newShift.getNgayKham())) {
            return;
        }
        ChiTieuKham next = pickQuota(newShift, "Trạm mới đã hết chỉ tiêu trong thời gian đã chọn.");
        if (current != null) {
            current.setSoLuongDaDat(Math.max(0, used(current) - 1));
            chiTieuKhamRepository.save(current);
        }
        next.setSoLuongDaDat(used(next) + 1);
        chiTieuKhamRepository.save(next);
        phieu.setMaChiTieu(next.getMaChiTieu());
    }

    private long calculateHoursRemaining(CaKham caKham) {
        if (caKham.getNgayKham() == null || caKham.getGioBatDau() == null) return 0;
        LocalDateTime apptDateTime = LocalDateTime.of(caKham.getNgayKham(), caKham.getGioBatDau());
        return Duration.between(LocalDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh")), apptDateTime).toHours();
    }

    private List<ChiTieuKham> applicableQuotas(CaKham shift) {
        if (shift.getMaTram() == null || shift.getNgayKham() == null) return List.of();
        String stationArea = tramYTeRepository.findById(shift.getMaTram())
                .map(TramYTe::getKhuVuc).orElse(null);
        int appointmentYear = shift.getNgayKham().getYear();
        return chiTieuKhamRepository.findByMaTram(shift.getMaTram()).stream()
                .filter(quota -> isPeriodForYear(quota.getKyApDung(), appointmentYear))
                .filter(quota -> areasMatch(stationArea, quota.getKhuVuc()))
                .filter(quota -> coversDate(quota, shift.getNgayKham()))
                .toList();
    }

    private boolean isPeriodForYear(String period, int year) {
        if (period == null || period.isBlank()) return false;
        var matcher = YEAR_PATTERN.matcher(period);
        while (matcher.find()) {
            if (Integer.parseInt(matcher.group()) == year) return true;
        }
        return false;
    }

    private boolean areasMatch(String stationArea, String quotaArea) {
        if (quotaArea == null || quotaArea.isBlank()) return true;
        if (stationArea == null || stationArea.isBlank()) return false;
        return normalizeArea(stationArea).equals(normalizeArea(quotaArea));
    }

    private String normalizeArea(String value) {
        String normalized = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd').replace('Đ', 'D');
        return normalized.toLowerCase(java.util.Locale.ROOT).replaceAll("\\s+", " ");
    }

    private int remainingQuota(ChiTieuKham quota) {
        int maximum = quota.getSoLuongToiDa() == null ? 0 : quota.getSoLuongToiDa();
        int used = quota.getSoLuongDaDat() == null ? 0 : quota.getSoLuongDaDat();
        return Math.max(0, maximum - used);
    }

    private AppointmentResponse toResponse(PhieuDangKy phieu) {
        CaKham caKham = phieu.getIdCaKham() != null
                ? caKhamRepository.findById(phieu.getIdCaKham()).orElse(null)
                : null;
        TramYTe tram = (caKham != null && caKham.getMaTram() != null)
                ? tramYTeRepository.findById(caKham.getMaTram()).orElse(null)
                : null;

        String dateStr = caKham != null && caKham.getNgayKham() != null ? caKham.getNgayKham().format(DATE_FMT) : "";
        String startStr = caKham != null && caKham.getGioBatDau() != null ? caKham.getGioBatDau().format(TIME_FMT) : "";
        String endStr = caKham != null && caKham.getGioKetThuc() != null ? caKham.getGioKetThuc().format(TIME_FMT) : "";
        String slotStr = (!startStr.isEmpty() && !endStr.isEmpty()) ? startStr + " – " + endStr : "";
        long hoursLeft = caKham != null ? Math.max(0, calculateHoursRemaining(caKham)) : 0;

        String uiStatus = switch (phieu.getTrangThai() != null ? phieu.getTrangThai() : "") {
            case "DA_DAT", "DA_TIEP_NHAN" -> "CONFIRMED";
            case "DA_KHAM" -> "COMPLETED";
            case "DA_HUY" -> "CANCELLED";
            default -> "PENDING";
        };

        return new AppointmentResponse(
                phieu.getMaPhieuDK(),
                phieu.getMaPhieuDK(),
                phieu.getMaQRHenKham() != null ? phieu.getMaQRHenKham() : "ĐÃ VÔ HIỆU HÓA",
                phieu.getMaGoi(),
                catalogRepository.findById(phieu.getMaGoi()).map(item -> item.getTenGoi()).orElse("Gói khám (" + phieu.getMaGoi() + ")"),
                dateStr,
                slotStr,
                startStr,
                caKham != null ? caKham.getMaTram() : "",
                tram != null ? tram.getTenTram() : (caKham != null ? caKham.getMaTram() : ""),
                tram != null && tram.getDiaChi() != null ? tram.getDiaChi() : "",
                uiStatus,
                hoursLeft,
                phieu.isLaKhamMienPhi()
        );
    }
}
