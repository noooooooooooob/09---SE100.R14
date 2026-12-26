package com.nhom09.backend.modules.manager.shiftmanagement;

import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.repository.BacSiRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ExamShiftService {
    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");

    private final CaKhamRepository shifts;
    private final PhieuDangKyRepository bookings;
    private final TramYTeRepository stations;
    private final BacSiRepository doctors;
    private final NguoiDungRepository people;

    public ExamShiftService(CaKhamRepository shifts, PhieuDangKyRepository bookings,
                            TramYTeRepository stations, BacSiRepository doctors, NguoiDungRepository people) {
        this.shifts = shifts;
        this.bookings = bookings;
        this.stations = stations;
        this.doctors = doctors;
        this.people = people;
    }

    @Transactional(readOnly = true)
    public List<ExamShiftResponse> list(LocalDate date, String stationCode) {
        if (!stationCode.isBlank()) scope.check(stationCode.trim());
        List<CaKham> items = shifts.findForManagement(date, stationCode.trim()).stream()
                .filter(s -> scope.stations().contains(s.getMaTram())).toList();
        if (items.isEmpty()) return List.of();

        Set<UUID> referenced = new HashSet<>(
                bookings.findReferencedShiftIds(items.stream().map(CaKham::getIdCaKham).toList()));
        Set<String> stationCodes = items.stream().map(CaKham::getMaTram).filter(Objects::nonNull).collect(Collectors.toSet());
        Set<UUID> doctorIds = items.stream().map(CaKham::getIdBacSi).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<String, TramYTe> stationLookup = stations.findAllById(stationCodes).stream()
                .collect(Collectors.toMap(TramYTe::getMaTram, Function.identity()));
        Map<UUID, NguoiDung> doctorLookup = people.findAllById(doctorIds).stream()
                .collect(Collectors.toMap(NguoiDung::getIdNguoiDung, Function.identity()));
        LocalDateTime now = LocalDateTime.now(VIETNAM);
        return items.stream().map(shift -> response(shift, stationLookup.get(shift.getMaTram()),
                doctorLookup.get(shift.getIdBacSi()), editBlockedReason(shift, referenced.contains(shift.getIdCaKham()), now)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ExamShiftResponse.DoctorOption> doctorOptions(String stationCode) {
        scope.check(stationCode.trim());
        return doctors.findShiftDoctors(stationCode.trim()).stream()
                .filter(doctor -> doctor.getStatus() == AccountStatus.HOAT_DONG)
                .map(doctor -> new ExamShiftResponse.DoctorOption(doctor.getId(), doctor.getName(), doctor.getCode()))
                .toList();
    }

    @Transactional
    public ExamShiftResponse create(ExamShiftRequest request) {
        CaKham shift = new CaKham();
        shift.setSoLuotDaDat(0);
        return save(shift, request);
    }

    @Transactional
    public ExamShiftResponse update(UUID id, ExamShiftRequest request) {
        CaKham shift = shifts.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám"));
        scope.check(shift.getMaTram());
        String blocked = editBlockedReason(shift, bookings.existsByIdCaKham(id), LocalDateTime.now(VIETNAM));
        if (blocked != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, blocked);
        }
        return save(shift, request);
    }

    private ExamShiftResponse save(CaKham shift, ExamShiftRequest request) {
        scope.check(request.stationCode().trim());
        if (!java.util.Set.of("07:30-09:00","09:00-10:30","10:30-11:30","13:30-15:00","15:00-16:30")
                .contains(request.startTime() + "-" + request.endTime())) {
            throw new IllegalArgumentException("Chọn một trong năm khung giờ khám quy định");
        }
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu");
        }
        if (!LocalDateTime.of(request.date(), request.startTime()).isAfter(LocalDateTime.now(VIETNAM))) {
            throw new IllegalArgumentException("Giờ bắt đầu ca khám phải ở trong tương lai");
        }
        TramYTe station = stations.findById(request.stationCode().trim())
                .orElseThrow(() -> new IllegalArgumentException("Trạm y tế không tồn tại"));

        // Serialize changes for the same doctor so concurrent writes cannot create overlapping shifts.
        BacSi doctor = doctors.lockById(request.doctorId())
                .orElseThrow(() -> new IllegalArgumentException("Bác sĩ không tồn tại"));
        if (!station.getMaTram().equals(doctor.getMaTram())) {
            throw new IllegalArgumentException("Bác sĩ phải thuộc trạm y tế đã chọn");
        }
        NguoiDung person = people.findById(doctor.getIdNguoiDung())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy hồ sơ bác sĩ"));
        Account account = person.getTaiKhoan();
        if (account == null || account.getRole() != Role.BAC_SI || !account.isActive()) {
            throw new IllegalArgumentException("Tài khoản bác sĩ phải đang hoạt động");
        }
        boolean overlaps = shifts.findByIdBacSiAndNgayKhamAndGioBatDauLessThanAndGioKetThucGreaterThan(
                        request.doctorId(), request.date(), request.endTime(), request.startTime())
                .stream().anyMatch(other -> !other.getIdCaKham().equals(shift.getIdCaKham()));
        if (overlaps) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bác sĩ đã có ca khám trùng khung giờ này");
        }

        shift.setMaTram(station.getMaTram());
        shift.setIdBacSi(doctor.getIdNguoiDung());
        shift.setNgayKham(request.date());
        shift.setGioBatDau(request.startTime());
        shift.setGioKetThuc(request.endTime());
        return response(shifts.save(shift), station, person, null);
    }

    private static String editBlockedReason(CaKham shift, boolean hasBooking, LocalDateTime now) {
        if (shift.getNgayKham() != null && shift.getGioBatDau() != null
                && !LocalDateTime.of(shift.getNgayKham(), shift.getGioBatDau()).isAfter(now)) {
            return "Ca khám đã bắt đầu";
        }
        if (hasBooking && booked(shift) == 0) return "Ca còn phiếu lịch sử (kể cả phiếu đã hủy), cần giữ nguyên để đối chiếu";
        if (booked(shift) > 0) return "Ca đã có phiếu đăng ký";
        return null;
    }

    private static ExamShiftResponse response(CaKham shift, TramYTe station, NguoiDung doctor, String blocked) {
        return new ExamShiftResponse(shift.getIdCaKham(), shift.getMaTram(),
                station == null ? null : station.getTenTram(), shift.getIdBacSi(),
                doctor == null ? null : doctor.getHoTen(), shift.getNgayKham(),
                shift.getGioBatDau(), shift.getGioKetThuc(), booked(shift), blocked);
    }

    private static int booked(CaKham shift) {
        return shift.getSoLuotDaDat() == null ? 0 : shift.getSoLuotDaDat();
    }
}
