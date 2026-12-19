package com.nhom09.backend.modules.manager.uc20_coordinate_schedules.service;

import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.DinhMucBacSi;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.common.scheduling.DinhMucBacSiRepository;
import com.nhom09.backend.common.scheduling.DoctorCapacityService;
import com.nhom09.backend.common.scheduling.AppointmentQr;
import com.nhom09.backend.common.scheduling.DoctorLoadRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.AdjustDailyLimitRequest;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse.DoctorLoad;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse.ShiftLoad;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse.Slot;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.ScheduleCoordinationResponse.Summary;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.dto.TransferAppointmentsRequest;
import com.nhom09.backend.modules.manager.uc20_coordinate_schedules.repository.ScheduleAppointmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * UC20 – Điều phối lịch khám: xem tải theo bác sĩ, điều chỉnh định mức ngày (tối đa 50),
 * chuyển luồng lịch hẹn giữa các ca của cùng một trạm trong cùng một ngày.
 */
@Service
public class ScheduleCoordinationService {
    @org.springframework.beans.factory.annotation.Autowired
    private com.nhom09.backend.modules.manager.service.ManagerScope scope;

    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter KEY_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("HH'h'mm");
    private static final String STATUS_BOOKED = "DA_DAT";

    private final DoctorLoadRepository shiftRepository;
    private final CaKhamRepository shiftLocks;
    private final DinhMucBacSiRepository limitRepository;
    private final ScheduleAppointmentRepository appointmentRepository;
    private final TramYTeRepository stationRepository;
    private final DoctorCapacityService capacity;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

    public ScheduleCoordinationService(
            DoctorLoadRepository shiftRepository,
            CaKhamRepository shiftLocks,
            DinhMucBacSiRepository limitRepository,
            ScheduleAppointmentRepository appointmentRepository,
            TramYTeRepository stationRepository,
            DoctorCapacityService capacity,
            org.springframework.jdbc.core.JdbcTemplate jdbc
    ) {
        this.shiftRepository = shiftRepository;
        this.shiftLocks = shiftLocks;
        this.limitRepository = limitRepository;
        this.appointmentRepository = appointmentRepository;
        this.stationRepository = stationRepository;
        this.capacity = capacity;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public ScheduleCoordinationResponse overview(LocalDate date) {
        return buildOverview(date != null ? date : today());
    }

    /** Luồng 5a: điều chỉnh định mức của một bác sĩ trong một ngày (không vượt 50, không nhỏ hơn số đã đăng ký). */
    @Transactional
    public ScheduleCoordinationResponse adjustDailyLimit(AdjustDailyLimitRequest request, UUID managerId) {
        requireNotPast(request.date());
        scope.check(lockActive(request.doctorId()));
        if (!shiftRepository.existsByIdBacSiAndNgayKham(request.doctorId(), request.date())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bác sĩ không có lịch khám trong ngày này");
        }
        int booked = capacity.bookedOnDay(request.doctorId(), request.date());
        if (request.limit() < booked) {
            throw new IllegalArgumentException("Định mức không được nhỏ hơn số lượt đã đăng ký (" + booked
                    + "). Hãy chuyển bớt lịch hẹn sang bác sĩ khác trước");
        }
        DinhMucBacSi record = limitRepository.findByIdBacSiAndNgayKham(request.doctorId(), request.date())
                .orElseGet(() -> {
                    DinhMucBacSi created = new DinhMucBacSi();
                    created.setIdBacSi(request.doctorId());
                    created.setNgayKham(request.date());
                    return created;
                });
        record.setSoLuotToiDa(request.limit());
        record.setNgayCapNhat(OffsetDateTime.now());
        record.setIdQuanLy(managerId);
        limitRepository.save(record);
        return buildOverview(request.date());
    }

    /** Luồng 5b: chuyển N lịch hẹn (đăng ký muộn nhất trước) từ ca nguồn sang ca đích. */
    @Transactional
    public ScheduleCoordinationResponse transfer(TransferAppointmentsRequest request) {
        if (request.fromShiftId().equals(request.toShiftId())) {
            throw new IllegalArgumentException("Ca nguồn và ca đích phải khác nhau");
        }
        // Lock bookings first, then shifts in a stable order, as in citizen rescheduling.
        List<PhieuDangKy> movable = appointmentRepository
                .findByIdCaKhamAndTrangThaiOrderByNgayTaoDesc(request.fromShiftId(), STATUS_BOOKED);
        List<CaKham> lockedShifts = shiftLocks.lockByIds(List.of(request.fromShiftId(), request.toShiftId()));
        CaKham from = lockedShifts.stream().filter(shift -> shift.getIdCaKham().equals(request.fromShiftId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám nguồn"));
        CaKham to = lockedShifts.stream().filter(shift -> shift.getIdCaKham().equals(request.toShiftId())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ca khám đích"));

        if (!Objects.equals(from.getNgayKham(), to.getNgayKham())) {
            throw new IllegalArgumentException("Chỉ chuyển luồng giữa các ca trong cùng một ngày");
        }
        // Cùng trạm và cùng ngày thì chỉ tiêu khám miễn phí (CHITIEUKHAM) của phiếu vẫn đúng, không cần tính lại.
        if (!Objects.equals(from.getMaTram(), to.getMaTram())) {
            throw new IllegalArgumentException("Chỉ chuyển luồng giữa các ca của cùng một trạm y tế");
        }
        scope.check(from.getMaTram());
        requireNotPast(from.getNgayKham());
        if (!future(to)) throw new IllegalArgumentException("Ca nhận đã bắt đầu");
        if (!to.getMaTram().equals(lockActive(to.getIdBacSi())))
            throw new IllegalArgumentException("Bác sĩ đã đổi trạm");

        int count = request.count();
        if (count > movable.size()) {
            throw new IllegalArgumentException("Ca nguồn chỉ có " + movable.size()
                    + " lịch hẹn ở trạng thái Đã đặt có thể chuyển");
        }

        boolean sameDoctor = Objects.equals(from.getIdBacSi(), to.getIdBacSi());
        if (!sameDoctor) {
            capacity.assertCanBook(to.getIdBacSi(), to.getNgayKham(), count,
                    "Bác sĩ nhận không đủ chỗ trong ngày (định mức hiện tại "
                            + capacity.dailyLimit(to.getIdBacSi(), to.getNgayKham()) + " lượt)");
        }

        List<PhieuDangKy> moving = movable.subList(0, count);
        for (PhieuDangKy phieu : moving) {
            phieu.setIdCaKham(to.getIdCaKham());
            // Cấp lại mã QR như khi người dân dời lịch.
            phieu.setMaQRHenKham(AppointmentQr.issue());
        }
        appointmentRepository.saveAll(moving);

        from.setSoLuotDaDat(Math.max(0, nz(from.getSoLuotDaDat()) - count));
        to.setSoLuotDaDat(nz(to.getSoLuotDaDat()) + count);
        shiftRepository.save(from);
        shiftRepository.save(to);
        return buildOverview(from.getNgayKham());
    }

    private String lockActive(UUID doctor) {
        var stations = jdbc.queryForList("""
            select "maTram" from "BACSI" where "idNguoiDung"=? for update
            """, String.class, doctor);
        if (stations.isEmpty() || !active(doctor))
            throw new IllegalArgumentException("Bác sĩ không còn hoạt động");
        return stations.getFirst();
    }

    private boolean active(UUID doctor) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
            select exists(select 1 from "NGUOIDUNG" n join "TAIKHOAN" t using ("idTaiKhoan")
              where n."idNguoiDung"=? and lower(t."trangThai") in ('hoạt động','hoat_dong','active','hoat dong'))
            """, Boolean.class, doctor));
    }

    private static boolean future(CaKham s) {
        return s.getGioBatDau() != null && s.getNgayKham().atTime(s.getGioBatDau())
                .isAfter(java.time.LocalDateTime.now(VN));
    }

    private ScheduleCoordinationResponse buildOverview(LocalDate date) {
        List<CaKham> shifts = shiftRepository.findByNgayKhamOrderByGioBatDauAsc(date).stream()
                .filter(s -> s.getIdBacSi() != null && scope.stations().contains(s.getMaTram()))
                .toList();

        Map<String, Slot> slotMap = new LinkedHashMap<>();
        for (CaKham s : shifts) {
            slotMap.putIfAbsent(slotKey(s), new Slot(slotKey(s), slotLabel(s)));
        }

        Set<UUID> doctorIds = shifts.stream().map(CaKham::getIdBacSi)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        Map<UUID, String[]> names = new HashMap<>();
        if (!doctorIds.isEmpty()) {
            for (Object[] row : shiftRepository.findDoctorNames(doctorIds)) {
                names.put((UUID) row[0], new String[]{(String) row[1], (String) row[2]});
            }
        }
        Map<String, String> stationNames = stationRepository
                .findAllById(shifts.stream().map(CaKham::getMaTram).filter(Objects::nonNull).collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(TramYTe::getMaTram,
                        t -> t.getTenTram() != null ? t.getTenTram() : t.getMaTram(), (a, b) -> a));
        Map<UUID, Integer> limits = limitRepository.findByNgayKham(date).stream()
                .collect(Collectors.toMap(DinhMucBacSi::getIdBacSi, DinhMucBacSi::getSoLuotToiDa, (a, b) -> a));

        Map<UUID, List<CaKham>> byDoctor = shifts.stream()
                .collect(Collectors.groupingBy(CaKham::getIdBacSi, LinkedHashMap::new, Collectors.toList()));

        List<DoctorLoad> doctors = byDoctor.entrySet().stream().map(entry -> {
            UUID doctorId = entry.getKey();
            List<CaKham> doctorShifts = entry.getValue();
            int total = doctorShifts.stream().mapToInt(s -> nz(s.getSoLuotDaDat())).sum();
            int limit = Math.min(limits.getOrDefault(doctorId, DoctorCapacityService.MAX_DAILY),
                    DoctorCapacityService.MAX_DAILY);
            String[] name = names.get(doctorId);
            String stationCode = doctorShifts.get(0).getMaTram();
            boolean active = active(doctorId);
            List<ShiftLoad> shiftLoads = doctorShifts.stream()
                    .map(s -> new ShiftLoad(s.getIdCaKham(), slotKey(s), slotLabel(s), s.getMaTram(),
                            nz(s.getSoLuotDaDat()), active && future(s)))
                    .toList();
            return new DoctorLoad(
                    doctorId,
                    name != null && name[0] != null ? name[0] : "Bác sĩ (không rõ tên)",
                    name != null ? name[1] : null,
                    stationNames.getOrDefault(stationCode, stationCode),
                    limit,
                    total,
                    total >= limit,
                    shiftLoads);
        }).sorted(Comparator.comparing(DoctorLoad::doctorName, String.CASE_INSENSITIVE_ORDER)).toList();

        int booked = doctors.stream().mapToInt(DoctorLoad::total).sum();
        int available = doctors.stream().filter(d -> d.shifts().stream().anyMatch(ShiftLoad::canReceive)).mapToInt(d -> Math.max(0, d.limit() - d.total())).sum();
        int fullDoctors = (int) doctors.stream().filter(DoctorLoad::full).count();

        return new ScheduleCoordinationResponse(
                date,
                DoctorCapacityService.MAX_DAILY,
                new Summary(doctors.size(), booked, available, fullDoctors),
                List.copyOf(slotMap.values()),
                doctors);
    }

    private static String slotKey(CaKham s) {
        return s.getGioBatDau().format(KEY_FMT) + "-" + s.getGioKetThuc().format(KEY_FMT);
    }

    private static String slotLabel(CaKham s) {
        return s.getGioBatDau().format(LABEL_FMT) + "\u2013" + s.getGioKetThuc().format(LABEL_FMT);
    }

    private static int nz(Integer value) {
        return value != null ? value : 0;
    }

    private static LocalDate today() {
        return LocalDate.now(VN);
    }

    private static void requireNotPast(LocalDate date) {
        if (date.isBefore(today())) {
            throw new IllegalArgumentException("Không thể điều chỉnh lịch của ngày đã qua");
        }
    }
}
