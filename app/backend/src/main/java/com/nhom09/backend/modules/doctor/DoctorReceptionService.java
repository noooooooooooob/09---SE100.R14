package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.common.model.entity.CaKham;
import com.nhom09.backend.common.model.entity.GoiKham;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.PhieuKham;
import com.nhom09.backend.common.model.entity.ThamSo;
import com.nhom09.backend.common.model.entity.TheBHYT;
import com.nhom09.backend.common.model.entity.TramYTe;
import com.nhom09.backend.common.scheduling.DoctorCapacityService;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.citizen.dashboard.CitizenInsuranceRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.CaKhamRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.TramYTeRepository;
import com.nhom09.backend.modules.bhyt.uc26_verify_bhyt.service.BHYTReconciliationService;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Appointment;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.AppointmentStatus;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.CoverageSource;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.InsuranceStatus;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Lookup;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.LookupMethod;
import com.nhom09.backend.modules.doctor.DoctorReceptionDtos.Schedule;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.Collection;
import java.util.Comparator;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DoctorReceptionService {
    static final String BOOKED = "DA_DAT";
    static final String RECEIVED = "DA_TIEP_NHAN";
    static final String VISITED = "DA_KHAM";
    static final String EXAM_OPEN = "DANG_KHAM";
    static final String EXAM_COMPLETE = "HOAN_TAT";
    private static final List<String> SCHEDULE_STATES = List.of(BOOKED, RECEIVED, VISITED);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final DoctorContext context;
    private final DoctorCapacityService capacity;
    private final CaKhamRepository shifts;
    private final PhieuDangKyRepository bookings;
    private final TramYTeRepository stations;
    private final NguoiDanRepository citizens;
    private final NguoiDungRepository users;
    private final CatalogRepository packages;
    private final SoSucKhoeRepository healthRecords;
    private final CitizenInsuranceRepository insuranceCards;
    private final BHYTReconciliationService reconciliation;
    private final DoctorExamRepository exams;
    private final DoctorParameterRepository parameters;

    public Schedule today(AccountPrincipal principal) {
        BacSi doctor = context.requireDoctor(principal);
        LocalDate date = context.today();
        String stationName = stations.findById(doctor.getMaTram()).map(TramYTe::getTenTram).orElse(doctor.getMaTram());
        Map<UUID, CaKham> assignedShifts = index(shiftsFor(doctor, date), CaKham::getIdCaKham);
        if (assignedShifts.isEmpty()) {
            return new Schedule(date, doctor.getMaTram(), stationName, capacity.dailyLimit(doctor.getIdNguoiDung(), date), List.of());
        }

        List<PhieuDangKy> appointments = bookings.findByIdCaKhamInAndTrangThaiIn(assignedShifts.keySet(), SCHEDULE_STATES);
        Set<UUID> patientIds = appointments.stream().map(PhieuDangKy::getIdNguoiDan).collect(Collectors.toSet());
        Set<String> packageCodes = appointments.stream().map(PhieuDangKy::getMaGoi).collect(Collectors.toSet());
        List<String> bookingCodes = appointments.stream().map(PhieuDangKy::getMaPhieuDK).toList();
        Map<UUID, NguoiDan> people = index(citizens.findAllById(patientIds), NguoiDan::getIdNguoiDung);
        Map<UUID, NguoiDung> identities = index(users.findAllById(patientIds), NguoiDung::getIdNguoiDung);
        Map<String, GoiKham> catalog = index(packages.findAllById(packageCodes), GoiKham::getMaGoi);
        Map<String, PhieuKham> examByBooking = bookingCodes.isEmpty() ? Map.of()
                : index(exams.findByMaPhieuDKIn(bookingCodes).stream()
                        .filter(exam -> DoctorContext.owns(doctor, exam.getIdBacSi(), exam.getMaTram())).toList(), PhieuKham::getMaPhieuDK);
        Map<UUID, List<TheBHYT>> cardsByPatient = patientIds.isEmpty() ? Map.of()
                : insuranceCards.findByIdNguoiDanIn(patientIds).stream().collect(Collectors.groupingBy(TheBHYT::getIdNguoiDan));
        Set<String> budgetGroups = budgetGroups();
        List<Appointment> items = appointments.stream()
                .sorted(Comparator.comparing((PhieuDangKy row) -> assignedShifts.get(row.getIdCaKham()).getGioBatDau())
                        .thenComparing(PhieuDangKy::getSoThuTu, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(PhieuDangKy::getMaPhieuDK))
                .map(row -> {
                    UUID patient = row.getIdNguoiDan();
                    InsuranceStatus insurance = insuranceStatus(cardsByPatient.getOrDefault(patient, List.of()), date);
                    return view(row, assignedShifts.get(row.getIdCaKham()), people.get(patient), identities.get(patient),
                            catalog.get(row.getMaGoi()), examByBooking.get(row.getMaPhieuDK()),
                            insurance, coverage(insurance, people.get(patient), budgetGroups));
                }).toList();
        return new Schedule(date, doctor.getMaTram(), stationName, capacity.dailyLimit(doctor.getIdNguoiDung(), date), items);
    }

    public Appointment lookup(AccountPrincipal principal, Lookup lookup) {
        BacSi doctor = context.requireDoctor(principal);
        LocalDate date = context.today();
        String code = appointmentCode(doctor, date, lookup);
        PhieuDangKy booking = bookings.findById(code).orElseThrow(DoctorReceptionService::notFound);
        CaKham shift = requireAssignedShift(doctor, booking, date);
        requireCurrentQr(booking, lookup);
        PhieuKham exam = exams.findByMaPhieuDK(code).filter(row -> DoctorContext.owns(doctor, row.getIdBacSi(), row.getMaTram())).orElse(null);
        InsuranceStatus insurance = checkInsurance(booking, date);
        NguoiDan patient = citizens.findById(booking.getIdNguoiDan()).orElseThrow(DoctorReceptionService::notFound);
        return view(booking, shift, exam, patient, insurance, coverage(insurance, patient, budgetGroups()));
    }

    @Transactional
    public Appointment checkIn(AccountPrincipal principal, Lookup lookup) {
        BacSi doctor = context.requireDoctor(principal);
        LocalDate date = context.today();
        String code = appointmentCode(doctor, date, lookup);
        if (lookup.expectedAppointmentId() != null && !code.equals(lookup.expectedAppointmentId())) {
            throw conflict("Lịch hẹn đã thay đổi sau khi tra cứu. Vui lòng tra cứu lại.");
        }
        PhieuDangKy booking = bookings.lockByCode(code).orElseThrow(DoctorReceptionService::notFound);
        CaKham shift = requireAssignedShift(doctor, booking, date);
        requireCurrentQr(booking, lookup);

        PhieuKham existing = exams.findByMaPhieuDK(code).orElse(null);
        InsuranceStatus insurance = checkInsurance(booking, date);
        NguoiDan patient = citizens.lockById(booking.getIdNguoiDan()).orElseThrow(DoctorReceptionService::notFound);
        CoverageSource source = coverage(insurance, patient, budgetGroups());
        if (existing != null) {
            if (!DoctorContext.owns(doctor, existing.getIdBacSi(), existing.getMaTram())) throw notFound();
            if (RECEIVED.equals(booking.getTrangThai()) || VISITED.equals(booking.getTrangThai())) {
                return view(booking, shift, existing, patient, insurance, source);
            }
            throw conflict("Phiếu đăng ký và phiếu khám không cùng trạng thái.");
        }
        if (!BOOKED.equals(booking.getTrangThai())) throw conflict("Phiếu đăng ký không còn chờ tiếp nhận.");
        if (booking.isLaKhamMienPhi()
                && bookings.countOtherVisitsInYear(patient.getIdNguoiDung(), code, date.withDayOfYear(1),
                date.withMonth(12).withDayOfMonth(31), List.of(RECEIVED, VISITED)) > 0) {
            throw conflict("Người dân đã có lượt khám sàng lọc miễn phí được tiếp nhận trong năm.");
        }

        if (source == null) {
            try {
                reconciliation.requireReconciled(booking.getIdNguoiDan(), date);
            } catch (ResponseStatusException e) {
                if (e.getStatusCode().value() != 503) throw e;
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Chưa xác nhận được điều kiện hưởng. Vui lòng thử lại sau khi đối soát BHYT.", e);
            }
            insurance = InsuranceStatus.VERIFIED;
            source = CoverageSource.BHYT;
        }
        var healthRecord = healthRecords.findByIdNguoiDan(booking.getIdNguoiDan())
                .orElseThrow(() -> conflict("Người dân chưa có Sổ sức khỏe."));

        stations.lockByCode(doctor.getMaTram()).orElseThrow(DoctorReceptionService::notFound);
        if (booking.getSoThuTu() == null) {
            booking.setSoThuTu(bookings.maxQueueNumber(doctor.getMaTram(), date) + 1);
        }
        booking.setTrangThai(RECEIVED);
        PhieuKham exam = new PhieuKham();
        exam.setMaPhieuKham("PK-" + UUID.randomUUID());
        exam.setNgayKham(context.now());
        exam.setTrangThai(EXAM_OPEN);
        exam.setMaPhieuDK(code);
        exam.setMaSo(healthRecord.getMaSo());
        exam.setIdBacSi(doctor.getIdNguoiDung());
        exam.setMaTram(doctor.getMaTram());
        exam.setMaGoi(booking.getMaGoi());
        exams.save(exam);
        return view(booking, shift, exam, patient, insurance, source);
    }

    private String appointmentCode(BacSi doctor, LocalDate date, Lookup lookup) {
        String value = lookup.value().strip();
        if (lookup.method() == LookupMethod.QR) {
            return bookings.findCodeByQr(value).orElseThrow(DoctorReceptionService::notFound);
        }
        if (!value.matches("[0-9]{12}")) throw new IllegalArgumentException("CCCD phải gồm 12 chữ số.");
        List<UUID> shiftIds = shiftsFor(doctor, date).stream().map(CaKham::getIdCaKham).toList();
        if (shiftIds.isEmpty()) throw notFound();
        UUID citizenId = citizens.findByCccd(value).map(NguoiDan::getIdNguoiDung)
                .orElseThrow(DoctorReceptionService::notFound);
        List<String> codes = bookings.findCodesForReception(citizenId, shiftIds, SCHEDULE_STATES);
        if (codes.size() > 1) throw conflict("Có nhiều lịch trong ngày. Vui lòng dùng QR của phiếu cần tiếp nhận.");
        return codes.stream().findFirst().orElseThrow(DoctorReceptionService::notFound);
    }

    private List<CaKham> shiftsFor(BacSi doctor, LocalDate date) {
        return shifts.findByIdBacSiAndMaTramAndNgayKhamOrderByGioBatDauAsc(
                doctor.getIdNguoiDung(), doctor.getMaTram(), date);
    }

    private CaKham requireAssignedShift(BacSi doctor, PhieuDangKy booking, LocalDate date) {
        if (!SCHEDULE_STATES.contains(booking.getTrangThai()) || booking.getIdCaKham() == null) throw notFound();
        return shifts.findById(booking.getIdCaKham())
                .filter(shift -> date.equals(shift.getNgayKham()) && DoctorContext.owns(doctor, shift.getIdBacSi(), shift.getMaTram()))
                .orElseThrow(DoctorReceptionService::notFound);
    }

    private InsuranceStatus checkInsurance(PhieuDangKy booking, LocalDate date) {
        return insuranceStatus(insuranceCards.findByIdNguoiDan(booking.getIdNguoiDan()), date);
    }

    private InsuranceStatus insuranceStatus(List<TheBHYT> cards, LocalDate date) {
        return cards.stream().max(Comparator.comparing(TheBHYT::getNgayHetHan, Comparator.nullsFirst(Comparator.naturalOrder())))
                .map(card -> {
                    LocalDate expiry = card.getNgayHetHan();
                    if (expiry != null && expiry.isBefore(date)) return InsuranceStatus.EXPIRED;
                    String status = Normalizer.normalize(Objects.toString(card.getTrangThaiDoiSoat(), ""), Normalizer.Form.NFD)
                            .replaceAll("\\p{M}", "").strip().toUpperCase(Locale.ROOT).replace('Đ', 'D').replace(' ', '_');
                    if (Set.of("KHONG_HOP_LE", "INVALID").contains(status)) return InsuranceStatus.INVALID;
                    if (expiry != null && Set.of("DA_DOI_SOAT_HOP_LE", "HOP_LE", "VALID").contains(status)) {
                        return InsuranceStatus.VERIFIED;
                    }
                    return InsuranceStatus.UNVERIFIED;
                }).orElse(InsuranceStatus.UNVERIFIED);
    }

    private Set<String> budgetGroups() {
        return parameters.findById("UC26_BUDGET_GROUPS").filter(row -> Boolean.TRUE.equals(row.getTinhTrang()))
                .map(ThamSo::getGiaTri)
                .map(value -> Arrays.stream(value.split("[,;\\n]")).map(String::strip)
                        .filter(group -> !group.isEmpty()).collect(Collectors.toSet()))
                .orElseGet(Set::of);
    }

    private static CoverageSource coverage(InsuranceStatus insurance, NguoiDan patient, Set<String> budgetGroups) {
        if (insurance == InsuranceStatus.VERIFIED) return CoverageSource.BHYT;
        String group = patient == null ? null : patient.getNhomDoiTuong();
        return group != null && budgetGroups.contains(group.strip()) ? CoverageSource.NGAN_SACH : null;
    }

    private Appointment view(PhieuDangKy booking, CaKham shift, PhieuKham exam, NguoiDan patient,
                             InsuranceStatus insurance, CoverageSource coverage) {
        UUID patientId = booking.getIdNguoiDan();
        return view(booking, shift, patient, users.findById(patientId).orElse(null),
                packages.findById(booking.getMaGoi()).orElse(null), exam, insurance, coverage);
    }

    private Appointment view(PhieuDangKy booking, CaKham shift, NguoiDan patient, NguoiDung identity,
                             GoiKham screeningPackage, PhieuKham exam, InsuranceStatus insurance, CoverageSource coverage) {
        LocalDate birth = identity == null ? null : identity.getNgaySinh();
        String gender = identity == null || identity.getGioiTinh() == null ? null : switch (identity.getGioiTinh().name()) {
            case "NAM" -> "Nam";
            case "NU" -> "Nữ";
            default -> "Khác";
        };
        AppointmentStatus status = switch (booking.getTrangThai()) {
            case RECEIVED -> AppointmentStatus.IN_PROGRESS;
            case VISITED -> AppointmentStatus.COMPLETED;
            default -> AppointmentStatus.WAITING;
        };
        return new Appointment(booking.getMaPhieuDK(), booking.getIdNguoiDan(), identity == null ? null : identity.getHoTen(),
                DoctorContext.maskIdentifier(patient == null ? null : patient.getCccd()),
                DoctorContext.maskIdentifier(identity == null ? null : identity.getSoDienThoai()),
                birth == null ? null : Period.between(birth, shift.getNgayKham()).getYears(), birth, gender,
                screeningPackage == null ? booking.getMaGoi() : screeningPackage.getTenGoi(), shift.getGioBatDau().format(TIME),
                shift.getGioBatDau().isBefore(LocalTime.NOON) ? "Sáng" : "Chiều", status, insurance, coverage,
                booking.getSoThuTu(), exam == null ? null : exam.getMaPhieuKham());
    }

    private static void requireCurrentQr(PhieuDangKy booking, Lookup lookup) {
        if (lookup.method() == LookupMethod.QR && !Objects.equals(booking.getMaQRHenKham(), lookup.value().strip())) {
            throw notFound();
        }
    }

    private static <K, V> Map<K, V> index(Collection<V> rows, Function<V, K> key) {
        return rows.stream().collect(Collectors.toMap(key, Function.identity()));
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch hẹn hợp lệ trong các ca được phân công hôm nay.");
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
