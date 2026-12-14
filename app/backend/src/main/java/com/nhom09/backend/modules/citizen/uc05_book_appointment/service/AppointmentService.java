package com.nhom09.backend.modules.citizen.uc05_book_appointment.service;

import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.ChiTieuKham;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.common.scheduling.DoctorCapacityService;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.response.AppointmentResponse;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.CreateAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.dto.request.RescheduleAppointmentRequest;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.ChiTieuKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class AppointmentService {

    private final PhieuDangKyRepository phieuDangKyRepository;
    private final CaKhamRepository caKhamRepository;
    private final ChiTieuKhamRepository chiTieuKhamRepository;
    private final TramYTeRepository tramYTeRepository;
    private final DoctorCapacityService capacity;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    public AppointmentService(
            PhieuDangKyRepository phieuDangKyRepository,
            CaKhamRepository caKhamRepository,
            ChiTieuKhamRepository chiTieuKhamRepository,
            TramYTeRepository tramYTeRepository,
            DoctorCapacityService capacity
    ) {
        this.phieuDangKyRepository = phieuDangKyRepository;
        this.caKhamRepository = caKhamRepository;
        this.chiTieuKhamRepository = chiTieuKhamRepository;
        this.tramYTeRepository = tramYTeRepository;
        this.capacity = capacity;
    }

    public List<AppointmentResponse> getMyAppointments(UUID idNguoiDan) {
        return phieuDangKyRepository.findByIdNguoiDanOrderByNgayTaoDesc(idNguoiDan)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(UUID idNguoiDan, CreateAppointmentRequest req) {
        boolean hasActive = phieuDangKyRepository.existsByIdNguoiDanAndTrangThaiIn(
                idNguoiDan, List.of("DA_DAT", "DA_TIEP_NHAN")
        );
        if (hasActive) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bạn đang có lịch sàng lọc còn hiệu lực trong năm (BR-02)."
            );
        }

        CaKham caKham = caKhamRepository.findById(req.shiftId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám."));

        int currentShiftCount = caKham.getSoLuotDaDat() != null ? caKham.getSoLuotDaDat() : 0;
        // UC20: giới hạn tính theo tổng lượt của bác sĩ trong ngày (tối đa 50, quản lý có thể đặt thấp hơn).
        capacity.assertCanBook(caKham.getIdBacSi(), caKham.getNgayKham(), 1,
                "Bác sĩ đã đủ số lượt khám trong ngày. Vui lòng chọn khung giờ hoặc ngày khác.");

        ChiTieuKham chiTieu = pickQuota(caKham, "Trạm y tế đã hết chỉ tiêu khám miễn phí trong thời gian đã chọn.");

        int currentQuotaUsed = chiTieu.getSoLuongDaDat() != null ? chiTieu.getSoLuongDaDat() : 0;
        chiTieu.setSoLuongDaDat(currentQuotaUsed + 1);
        chiTieuKhamRepository.save(chiTieu);

        caKham.setSoLuotDaDat(currentShiftCount + 1);
        caKhamRepository.save(caKham);

        String code = "DK-" + LocalDateTime.now().getYear() + "-" + (1000 + (int) (Math.random() * 9000));
        PhieuDangKy phieu = new PhieuDangKy();
        phieu.setMaPhieuDK(code);
        phieu.setIdNguoiDan(idNguoiDan);
        phieu.setMaGoi(req.packageCode());
        phieu.setIdCaKham(caKham.getIdCaKham());
        phieu.setMaChiTieu(chiTieu.getMaChiTieu());
        phieu.setMaQRHenKham("QR-" + code + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        phieu.setNgayTao(OffsetDateTime.now());
        phieu.setTrangThai("DA_DAT");

        return toResponse(phieuDangKyRepository.save(phieu));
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
        // Dời trong cùng bác sĩ + cùng ngày thì tổng lượt trong ngày không đổi nên không cần kiểm tra lại.
        boolean sameDoctorDay = Objects.equals(oldShift.getIdBacSi(), newShift.getIdBacSi())
                && Objects.equals(oldShift.getNgayKham(), newShift.getNgayKham());
        if (!sameDoctorDay) {
            capacity.assertCanBook(newShift.getIdBacSi(), newShift.getNgayKham(), 1,
                    "Bác sĩ của khung giờ mới đã đủ số lượt khám trong ngày.");
        }

        reassignQuotaIfNeeded(phieu, newShift);

        int oldShiftCount = oldShift.getSoLuotDaDat() != null ? oldShift.getSoLuotDaDat() : 0;
        oldShift.setSoLuotDaDat(Math.max(0, oldShiftCount - 1));
        newShift.setSoLuotDaDat(newShiftCount + 1);
        caKhamRepository.save(oldShift);
        caKhamRepository.save(newShift);

        phieu.setIdCaKham(newShift.getIdCaKham());
        phieu.setMaQRHenKham("QR-" + code + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());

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
        LocalDateTime apptDateTime = LocalDateTime.of(caKham.getNgayKham(), caKham.getGioBatDau());
        return Duration.between(LocalDateTime.now(), apptDateTime).toHours();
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
                "Gói khám (" + phieu.getMaGoi() + ")",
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