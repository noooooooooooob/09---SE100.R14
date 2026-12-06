package com.nhom09.backend.modules.citizen.uc05_book_appointment.service;

import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.ChiTieuKham;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.TheBHYT;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.modules.citizen.catalog.CatalogRepository;
import com.nhom09.backend.modules.citizen.catalog.CatalogService;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.BookingEligibilityResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.BookingSlotResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.BookingStationResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.ChiTieuKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TheBHYTRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class AppointmentService {

    private final PhieuDangKyRepository phieuDangKyRepository;
    private final CaKhamRepository caKhamRepository;
    private final ChiTieuKhamRepository chiTieuKhamRepository;
    private final TramYTeRepository tramYTeRepository;
    private final TheBHYTRepository theBHYTRepository;
    private final NguoiDungRepository nguoiDungRepository;
    private final CatalogService catalogService;
    private final CatalogRepository catalogRepository;

    private static final int MAX_DAILY_CAPACITY = 50;
    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final List<String> CAPACITY_STATUSES = List.of("DA_DAT", "DA_TIEP_NHAN", "DA_KHAM");
    private static final Set<String> VERIFIED_BHYT_STATUSES = Set.of(
            "DA_DOI_SOAT", "DA_XAC_MINH", "HOP_LE", "VALID", "VERIFIED"
    );
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter PERIOD_FMT = DateTimeFormatter.ofPattern("yyyy-MM");

    public AppointmentService(
            PhieuDangKyRepository phieuDangKyRepository,
            CaKhamRepository caKhamRepository,
            ChiTieuKhamRepository chiTieuKhamRepository,
            TramYTeRepository tramYTeRepository,
            TheBHYTRepository theBHYTRepository,
            NguoiDungRepository nguoiDungRepository,
            CatalogService catalogService,
            CatalogRepository catalogRepository
    ) {
        this.phieuDangKyRepository = phieuDangKyRepository;
        this.caKhamRepository = caKhamRepository;
        this.chiTieuKhamRepository = chiTieuKhamRepository;
        this.tramYTeRepository = tramYTeRepository;
        this.theBHYTRepository = theBHYTRepository;
        this.nguoiDungRepository = nguoiDungRepository;
        this.catalogService = catalogService;
        this.catalogRepository = catalogRepository;
    }

    public List<AppointmentResponse> getMyAppointments(UUID idNguoiDan) {
        return phieuDangKyRepository.findByIdNguoiDanOrderByNgayTaoDesc(idNguoiDan)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<BookingStationResponse> getBookingStations() {
        return tramYTeRepository.findAll(Sort.by(Sort.Direction.ASC, "tenTram")).stream()
                .map(station -> new BookingStationResponse(
                        station.getMaTram(), station.getTenTram(), station.getDiaChi()
                ))
                .toList();
    }

    public List<BookingSlotResponse> getBookingSlots(String stationId, LocalDate date) {
        validateFutureDate(date);
        TramYTe station = tramYTeRepository.findById(stationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy trạm y tế."));
        String period = date.format(PERIOD_FMT);
        int stationRemaining = remainingQuota(chiTieuKhamRepository.findByMaTram(station.getMaTram()), period);
        LocalDate today = LocalDate.now(APP_ZONE);
        LocalTime now = LocalTime.now(APP_ZONE);

        return caKhamRepository.findByMaTramAndNgayKhamOrderByGioBatDauAsc(stationId, date).stream()
                .filter(slot -> slot.getGioBatDau() != null && slot.getGioKetThuc() != null)
                .filter(slot -> date.isAfter(today) || slot.getGioBatDau().isAfter(now))
                .map(slot -> {
                    String doctorName = slot.getIdBacSi() == null ? null : nguoiDungRepository.findById(slot.getIdBacSi())
                            .map(user -> user.getHoTen()).orElse(null);
                    int dailyRemaining = slot.getIdBacSi() == null ? 0
                            : remainingDailyCapacity(slot.getIdBacSi(), date);
                    int remaining = Math.max(0, Math.min(dailyRemaining, stationRemaining));
                    boolean assigned = slot.getIdBacSi() != null && doctorName != null && !doctorName.isBlank();
                    return new BookingSlotResponse(
                            slot.getIdCaKham(), date, slot.getGioBatDau(), slot.getGioKetThuc(),
                            doctorName, assigned ? remaining : 0, assigned && remaining > 0
                    );
                })
                .toList();
    }

    public BookingEligibilityResponse getBookingEligibility(UUID idNguoiDan, LocalDate date) {
        validateFutureDate(date);
        return evaluateEligibility(idNguoiDan, date);
    }

    @Transactional
    public AppointmentResponse createAppointment(UUID idNguoiDan, CreateAppointmentRequest req) {
        if (req == null || req.packageCode() == null || req.packageCode().isBlank() || req.shiftId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn gói khám và khung giờ.");
        }

        nguoiDungRepository.findByIdForUpdate(idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Chưa có hồ sơ người dùng."));
        theBHYTRepository.findByCitizenIdForUpdate(idNguoiDan);
        catalogService.detail(idNguoiDan, req.packageCode());

        CaKham candidate = caKhamRepository.findById(req.shiftId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám."));
        LocalDate date = candidate.getNgayKham();
        validateFutureDate(date);
        if (candidate.getIdBacSi() == null || candidate.getMaTram() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ca khám chưa được phân công bác sĩ hoặc trạm y tế.");
        }
        if (date.equals(LocalDate.now(APP_ZONE))
                && (candidate.getGioBatDau() == null || !candidate.getGioBatDau().isAfter(LocalTime.now(APP_ZONE)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khung giờ này đã bắt đầu hoặc đã qua.");
        }

        BookingEligibilityResponse eligibility = evaluateEligibility(idNguoiDan, date);
        if (!eligibility.canBook()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, String.join(" ", eligibility.blockers()));
        }

        List<CaKham> doctorDay = caKhamRepository.findByDoctorAndDateForUpdate(candidate.getIdBacSi(), date);
        CaKham caKham = doctorDay.stream()
                .filter(slot -> slot.getIdCaKham().equals(candidate.getIdCaKham()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Ca khám đã thay đổi. Vui lòng tải lại khung giờ."));
        if (caKham.getMaTram() == null || caKham.getGioBatDau() == null || caKham.getGioKetThuc() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ca khám chưa đủ thông tin để đăng ký.");
        }
        if (date.equals(LocalDate.now(APP_ZONE)) && !caKham.getGioBatDau().isAfter(LocalTime.now(APP_ZONE))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khung giờ này đã bắt đầu hoặc đã qua.");
        }

        int dailyUsed = Math.max(
                (int) phieuDangKyRepository.countDoctorAppointmentsOnDate(candidate.getIdBacSi(), date, CAPACITY_STATUSES),
                doctorDay.stream().mapToInt(slot -> slot.getSoLuotDaDat() == null ? 0 : slot.getSoLuotDaDat()).sum()
        );
        String period = date.format(PERIOD_FMT);
        List<ChiTieuKham> quotas = chiTieuKhamRepository.findByStationAndPeriodForUpdate(caKham.getMaTram(), period);
        if (quotas.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạm chưa được cấu hình chỉ tiêu cho tháng khám này.");
        }
        int quotaRemaining = quotas.stream().mapToInt(this::remainingQuota).sum();
        int available = Math.min(MAX_DAILY_CAPACITY - dailyUsed, quotaRemaining);
        if (available <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày khám đã hết lượt theo bác sĩ hoặc chỉ tiêu tháng của trạm.");
        }

        ChiTieuKham chiTieu = quotas.stream()
                .filter(quota -> remainingQuota(quota) > 0)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạm chưa có chỉ tiêu cho tháng khám này."));

        chiTieu.setSoLuongDaDat((chiTieu.getSoLuongDaDat() == null ? 0 : chiTieu.getSoLuongDaDat()) + 1);
        chiTieuKhamRepository.save(chiTieu);

        caKham.setSoLuotDaDat((caKham.getSoLuotDaDat() == null ? 0 : caKham.getSoLuotDaDat()) + 1);
        caKhamRepository.save(caKham);

        String ticketId = UUID.randomUUID().toString();
        String code = "DK-" + date.getYear() + "-" + ticketId.substring(0, 8).toUpperCase(Locale.ROOT);
        PhieuDangKy phieu = new PhieuDangKy();
        phieu.setMaPhieuDK(code);
        phieu.setIdNguoiDan(idNguoiDan);
        phieu.setMaGoi(req.packageCode());
        phieu.setIdCaKham(caKham.getIdCaKham());
        phieu.setMaChiTieu(chiTieu.getMaChiTieu());
        phieu.setMaQRHenKham("QR-" + ticketId);
        phieu.setNgayTao(OffsetDateTime.now(APP_ZONE));
        phieu.setTrangThai("DA_DAT");

        return toResponse(phieuDangKyRepository.save(phieu));
    }

    private BookingEligibilityResponse evaluateEligibility(UUID idNguoiDan, LocalDate appointmentDate) {
        TheBHYT card = theBHYTRepository.findByIdNguoiDan(idNguoiDan).orElse(null);
        boolean bhytVerified = card != null
                && VERIFIED_BHYT_STATUSES.contains(normalizeStatus(card.getTrangThaiDoiSoat()))
                && card.getNgayHetHan() != null
                && !card.getNgayHetHan().isBefore(appointmentDate);
        String bhytStatus = card == null ? null : card.getTrangThaiDoiSoat();

        int year = appointmentDate.getYear();
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate nextYear = yearStart.plusYears(1);
        boolean freeRightAvailable = phieuDangKyRepository.countAppointmentsInPeriod(
                idNguoiDan, CAPACITY_STATUSES, yearStart, nextYear
        ) == 0;

        LocalDate today = LocalDate.now(APP_ZONE);
        boolean hasActiveAppointment = phieuDangKyRepository.countActiveAppointmentsFromNow(
                idNguoiDan, List.of("DA_DAT", "DA_TIEP_NHAN"), today
        ) > 0;

        List<String> blockers = new ArrayList<>();
        if (!bhytVerified) {
            if (card == null) blockers.add("Chưa có thẻ BHYT được lưu để xác minh.");
            else if (card.getNgayHetHan() != null && card.getNgayHetHan().isBefore(appointmentDate)) {
                blockers.add("Thẻ BHYT hết hạn trước ngày khám.");
            } else blockers.add("Thẻ BHYT chưa được đối soát hợp lệ.");
        }
        if (!freeRightAvailable) blockers.add("Quyền khám miễn phí năm " + year + " đã được sử dụng hoặc đang được giữ bởi lịch hẹn.");
        if (hasActiveAppointment) blockers.add("Bạn đang có lịch sàng lọc còn hiệu lực.");

        return new BookingEligibilityResponse(
                bhytVerified,
                bhytStatus,
                card == null ? null : card.getNgayHetHan(),
                year,
                freeRightAvailable,
                hasActiveAppointment,
                blockers.isEmpty(),
                List.copyOf(blockers)
        );
    }

    private int remainingDailyCapacity(UUID doctorId, LocalDate date) {
        List<CaKham> shifts = caKhamRepository.findByIdBacSiAndNgayKhamOrderByIdCaKham(doctorId, date);
        int recordedCount = (int) phieuDangKyRepository.countDoctorAppointmentsOnDate(doctorId, date, CAPACITY_STATUSES);
        int shiftCount = shifts.stream().mapToInt(shift -> shift.getSoLuotDaDat() == null ? 0 : shift.getSoLuotDaDat()).sum();
        return Math.max(0, MAX_DAILY_CAPACITY - Math.max(recordedCount, shiftCount));
    }

    private int remainingQuota(List<ChiTieuKham> quotas, String period) {
        return quotas.stream()
                .filter(quota -> period.equals(quota.getKyApDung()))
                .mapToInt(this::remainingQuota)
                .sum();
    }

    private int remainingQuota(ChiTieuKham quota) {
        int maximum = quota.getSoLuongToiDa() == null ? 0 : quota.getSoLuongToiDa();
        int used = quota.getSoLuongDaDat() == null ? 0 : quota.getSoLuongDaDat();
        return Math.max(0, maximum - used);
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) return "";
        String ascii = Normalizer.normalize(status, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_");
        return ascii.replaceAll("^_+|_+$", "");
    }

    private void validateFutureDate(LocalDate date) {
        if (date == null || date.isBefore(LocalDate.now(APP_ZONE))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày khám phải từ hôm nay trở đi.");
        }
    }

    @Transactional
    public AppointmentResponse cancelAppointment(UUID idNguoiDan, String code) {
        PhieuDangKy phieu = phieuDangKyRepository.findByMaPhieuDKAndIdNguoiDan(code, idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu đăng ký."));

        if (!"DA_DAT".equals(phieu.getTrangThai())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ có thể hủy lịch ở trạng thái Đã đặt.");
        }

        CaKham caKham = caKhamRepository.findById(phieu.getIdCaKham())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám."));

        if (calculateHoursRemaining(caKham) < 24) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ được phép hủy lịch trước giờ hẹn tối thiểu 24 giờ (BR-04)."
            );
        }

        phieu.setTrangThai("DA_HUY");
        phieu.setMaQRHenKham(null);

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
        PhieuDangKy phieu = phieuDangKyRepository.findByMaPhieuDKAndIdNguoiDan(code, idNguoiDan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu đăng ký."));

        if (!"DA_DAT".equals(phieu.getTrangThai())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ có thể dời lịch ở trạng thái Đã đặt.");
        }

        CaKham oldShift = caKhamRepository.findById(phieu.getIdCaKham())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám cũ."));

        if (calculateHoursRemaining(oldShift) < 24) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ được phép dời lịch trước giờ hẹn tối thiểu 24 giờ (BR-04)."
            );
        }

        CaKham newShift = caKhamRepository.findById(req.newShiftId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám mới."));

        int newShiftCount = newShift.getSoLuotDaDat() != null ? newShift.getSoLuotDaDat() : 0;
        if (newShiftCount >= MAX_DAILY_CAPACITY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Khung giờ mới đã đầy chỉ tiêu.");
        }

        if (!oldShift.getMaTram().equals(newShift.getMaTram())) {
            ChiTieuKham newChiTieu = chiTieuKhamRepository.findByMaTram(newShift.getMaTram())
                    .stream()
                    .filter(ct -> (ct.getSoLuongDaDat() != null ? ct.getSoLuongDaDat() : 0) < (ct.getSoLuongToiDa() != null ? ct.getSoLuongToiDa() : 0))
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạm mới đã hết chỉ tiêu."));

            if (phieu.getMaChiTieu() != null) {
                chiTieuKhamRepository.findById(phieu.getMaChiTieu()).ifPresent(oldCt -> {
                    int oldUsed = oldCt.getSoLuongDaDat() != null ? oldCt.getSoLuongDaDat() : 0;
                    oldCt.setSoLuongDaDat(Math.max(0, oldUsed - 1));
                    chiTieuKhamRepository.save(oldCt);
                });
            }

            int newUsed = newChiTieu.getSoLuongDaDat() != null ? newChiTieu.getSoLuongDaDat() : 0;
            newChiTieu.setSoLuongDaDat(newUsed + 1);
            chiTieuKhamRepository.save(newChiTieu);
            phieu.setMaChiTieu(newChiTieu.getMaChiTieu());
        }

        int oldShiftCount = oldShift.getSoLuotDaDat() != null ? oldShift.getSoLuotDaDat() : 0;
        oldShift.setSoLuotDaDat(Math.max(0, oldShiftCount - 1));
        newShift.setSoLuotDaDat(newShiftCount + 1);
        caKhamRepository.save(oldShift);
        caKhamRepository.save(newShift);

        phieu.setIdCaKham(newShift.getIdCaKham());
        phieu.setMaQRHenKham("QR-" + code + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());

        return toResponse(phieuDangKyRepository.save(phieu));
    }

    private long calculateHoursRemaining(CaKham caKham) {
        LocalDateTime apptDateTime = LocalDateTime.of(caKham.getNgayKham(), caKham.getGioBatDau());
        return Duration.between(LocalDateTime.now(APP_ZONE).toLocalDateTime(), apptDateTime).toHours();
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

        String packageName = phieu.getMaGoi() == null ? "Gói khám" : catalogRepository.findById(phieu.getMaGoi())
                .map(item -> item.getTenGoi() == null ? "Gói khám (" + phieu.getMaGoi() + ")" : item.getTenGoi())
                .orElse("Gói khám (" + phieu.getMaGoi() + ")");
        return new AppointmentResponse(
                phieu.getMaPhieuDK(),
                phieu.getMaPhieuDK(),
                phieu.getMaQRHenKham() != null ? phieu.getMaQRHenKham() : "ĐÃ VÔ HIỆU HÓA",
                phieu.getMaGoi(),
                packageName,
                dateStr,
                slotStr,
                startStr,
                caKham != null ? caKham.getMaTram() : "",
                tram != null ? tram.getTenTram() : (caKham != null ? caKham.getMaTram() : ""),
                tram != null && tram.getDiaChi() != null ? tram.getDiaChi() : "",
                uiStatus,
                hoursLeft
        );
    }
}
