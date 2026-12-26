package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.common.model.entity.ChiTietDonThuoc;
import com.nhom09.backend.common.model.entity.DonThuoc;
import com.nhom09.backend.common.model.entity.HoSoChuyenTuyen;
import com.nhom09.backend.common.model.entity.KetQuaCanLamSang;
import com.nhom09.backend.common.model.entity.LichTaiKham;
import com.nhom09.backend.common.model.entity.NguoiDung;
import com.nhom09.backend.common.model.entity.PhieuDangKy;
import com.nhom09.backend.common.model.entity.PhieuKham;
import com.nhom09.backend.common.model.entity.SinhHieu;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import com.nhom09.backend.common.model.entity.ThuocBHYT;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenExamVitalsRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenFollowUpRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenHealthAlertRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenLabResultRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenMedicineRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenPrescriptionLineRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.CitizenPrescriptionRepository;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.service.HealthRecordService;
import com.nhom09.backend.modules.citizen.uc05_book_appointment.repository.PhieuDangKyRepository;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Completion;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Conclusion;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ConclusionDraft;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ExamDetail;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ExamSummary;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Medicine;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.MedicineLine;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Prescription;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Referral;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.ReferralRequest;
import com.nhom09.backend.modules.doctor.DoctorClinicalDtos.Vitals;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.nhom09.backend.modules.doctor.DoctorReceptionService.EXAM_COMPLETE;
import static com.nhom09.backend.modules.doctor.DoctorReceptionService.EXAM_OPEN;
import static com.nhom09.backend.modules.doctor.DoctorReceptionService.RECEIVED;
import static com.nhom09.backend.modules.doctor.DoctorReceptionService.VISITED;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DoctorExamService {
    private static final String REFERRAL_PENDING = "CHO_GUI";
    private static final Map<String, LabDefinition> LABS = Map.of(
            "fasting-glucose", new LabDefinition("Đường huyết lúc đói", "mmol/L"),
            "total-cholesterol", new LabDefinition("Cholesterol toàn phần", "mmol/L"),
            "ecg", new LabDefinition("Điện tim (ECG)", "Kết quả"));

    private final DoctorContext context;
    private final DoctorExamRepository exams;
    private final PhieuDangKyRepository appointments;
    private final SoSucKhoeRepository records;
    private final NguoiDungRepository users;
    private final HealthRecordService healthRecordService;
    private final CitizenExamVitalsRepository vitals;
    private final CitizenLabResultRepository labs;
    private final CitizenHealthAlertRepository alerts;
    private final DoctorRiskService risk;
    private final CitizenMedicineRepository medicines;
    private final CitizenPrescriptionRepository prescriptions;
    private final CitizenPrescriptionLineRepository lines;
    private final DoctorReferralRepository referrals;
    private final CitizenFollowUpRepository followUps;

    public Page<ExamSummary> list(AccountPrincipal principal, PageRequest page) {
        BacSi doctor = context.requireDoctor(principal);
        return exams.findByIdBacSiAndMaTramOrderByNgayKhamDescMaPhieuKhamDesc(
                doctor.getIdNguoiDung(), doctor.getMaTram(), page).map(this::summary);
    }

    public ExamDetail get(AccountPrincipal principal, String code) {
        return detail(owned(context.requireDoctor(principal), code, false));
    }

    public HealthRecordResponse history(AccountPrincipal principal, String code) {
        PhieuKham exam = owned(context.requireDoctor(principal), code, false);
        HealthRecordResponse source = healthRecordService.getMyRecord(record(exam).getIdNguoiDan());
        var d = source.demographics();
        var demographics = new HealthRecordResponse.Demographics(d.fullName(), d.dateOfBirth(), d.gender(),
                d.maskedCccd(), DoctorContext.maskIdentifier(d.phoneNumber()), d.targetGroup());
        return new HealthRecordResponse(DoctorContext.maskIdentifier(source.recordCode()), source.bloodType(),
                source.createdAt(), source.updatedAt(), demographics, source.medicalNotes(), source.immunizations(), source.exams());
    }

    public List<Medicine> medicineCatalog(AccountPrincipal principal, String name) {
        context.requireDoctor(principal);
        return medicines.findByDuocPhepKeTrueAndTenThuocContainingIgnoreCaseOrderByTenThuocAscMaThuocAsc(
                name.strip(), PageRequest.of(0, 50)).stream()
                .map(drug -> new Medicine(drug.getMaThuoc(), drug.getTenThuoc(), drug.getDonViTinh()))
                .toList();
    }

    @Transactional
    public ExamDetail saveVitals(AccountPrincipal principal, String code, Vitals input) {
        PhieuKham exam = editable(principal, code);
        if (input.systolic() != null && input.diastolic() != null && input.systolic() <= input.diastolic()) {
            throw new IllegalArgumentException("Huyết áp tâm thu phải lớn hơn huyết áp tâm trương.");
        }
        BigDecimal bmi = calculateBmi(input);
        SinhHieu stored = vitals.findById(code).orElseGet(SinhHieu::new);
        boolean changed = !sameVitals(stored, input);
        stored.setMaPhieuKham(code);
        stored.setChieuCaoCM(input.heightCm());
        stored.setCanNangKg(input.weightKg());
        stored.setVongBungCm(input.waistCm());
        stored.setHuyetApTamThu(input.systolic());
        stored.setHuyetApTamTruong(input.diastolic());
        stored.setNhipTim(input.pulse());
        stored.setNhietDoC(input.temperatureC());
        stored.setBmi(bmi);
        vitals.save(stored);

        LabUpdate labUpdate = updateLabs(code, input.labResults());
        Integer suggested = risk.refresh(code, input, bmi, labUpdate.fastingGlucose());
        if (changed || labUpdate.changed() || !Objects.equals(exam.getMucNguyCoDeXuat(), suggested)) {
            exam.setMucNguyCoXacNhan(null);
            exam.setLyDoDieuChinh(null);
        }
        exam.setMucNguyCoDeXuat(suggested);
        return detail(exam);
    }

    @Transactional
    public ExamDetail saveConclusion(AccountPrincipal principal, String code, Conclusion input) {
        PhieuKham exam = editable(principal, code);
        requireMeasurements(code);
        String reason = clean(input.adjustmentReason());
        if (exam.getMucNguyCoDeXuat() != null && !exam.getMucNguyCoDeXuat().equals(input.riskLevel()) && reason == null) {
            throw new IllegalArgumentException("Nhập lý do khi điều chỉnh mức nguy cơ được gợi ý.");
        }
        exam.setMucNguyCoXacNhan(input.riskLevel());
        exam.setLyDoDieuChinh(reason);
        exam.setKetLuan(input.conclusion().strip());
        return detail(exam);
    }

    @Transactional
    public ExamDetail saveConclusionDraft(AccountPrincipal principal, String code, ConclusionDraft input) {
        PhieuKham exam = editable(principal, code);
        exam.setMucNguyCoXacNhan(input.riskLevel());
        exam.setLyDoDieuChinh(clean(input.adjustmentReason()));
        exam.setKetLuan(clean(input.conclusion()));
        return detail(exam);
    }

    @Transactional
    public ExamDetail prescribe(AccountPrincipal principal, String code, Prescription input) {
        PhieuKham exam = editable(principal, code);
        requireConclusion(exam);
        Map<String, MedicineLine> requested = new HashMap<>();
        for (MedicineLine row : input.items()) {
            if (requested.putIfAbsent(row.medicineCode().strip(), row) != null) {
                throw new IllegalArgumentException("Mỗi thuốc chỉ xuất hiện một lần trong đơn.");
            }
        }
        List<ThuocBHYT> allowed = medicines.findAllById(requested.keySet());
        if (allowed.size() != requested.size() || allowed.stream().anyMatch(drug -> !Boolean.TRUE.equals(drug.getDuocPhepKe()))) {
            throw new IllegalArgumentException("Đơn có thuốc ngoài danh mục được phép kê.");
        }
        DonThuoc prescription = prescriptions.findByMaPhieuKham(code).orElseGet(() -> {
            DonThuoc created = new DonThuoc();
            created.setMaDonThuoc("DT-" + UUID.randomUUID());
            created.setMaPhieuKham(code);
            created.setNgayKe(context.today());
            return created;
        });
        prescription.setLoiDan(clean(input.instructions()));
        prescription.setTrangThai("DA_KE");
        String prescriptionCode = prescriptions.save(prescription).getMaDonThuoc();
        Map<String, ChiTietDonThuoc> existing = lines.findByMaDonThuocIn(List.of(prescriptionCode)).stream()
                .collect(Collectors.toMap(ChiTietDonThuoc::getMaThuoc, Function.identity()));
        lines.deleteAll(existing.values().stream().filter(row -> !requested.containsKey(row.getMaThuoc())).toList());
        List<ChiTietDonThuoc> replacements = new ArrayList<>();
        requested.forEach((medicineCode, row) -> {
            ChiTietDonThuoc line = existing.getOrDefault(medicineCode, new ChiTietDonThuoc());
            line.setMaDonThuoc(prescriptionCode);
            line.setMaThuoc(medicineCode);
            line.setSoLuong(row.quantity());
            line.setLieuDung(row.dosage().strip());
            line.setCachDung(row.usage().strip());
            line.setSoNgay(row.days());
            replacements.add(line);
        });
        lines.saveAll(replacements);
        return detail(exam);
    }

    public Page<Referral> listReferrals(AccountPrincipal principal, PageRequest page) {
        BacSi doctor = context.requireDoctor(principal);
        return referrals.findOwned(doctor.getIdNguoiDung(), doctor.getMaTram(), page).map(this::referral);
    }

    public Referral referralDetail(AccountPrincipal principal, String code) {
        BacSi doctor = context.requireDoctor(principal);
        return referrals.findOwnedByCode(code, doctor.getIdNguoiDung(), doctor.getMaTram())
                .map(this::referral).orElseThrow(DoctorExamService::notFound);
    }

    @Transactional
    public Referral saveReferral(AccountPrincipal principal, String code, ReferralRequest input) {
        PhieuKham exam = editable(principal, code);
        requireConclusion(exam);
        LocalDate today = context.today();
        HoSoChuyenTuyen row = referrals.findByMaPhieuKham(code).orElseGet(() -> {
            HoSoChuyenTuyen created = new HoSoChuyenTuyen();
            created.setMaChuyenTuyen("CT-" + UUID.randomUUID());
            created.setMaPhieuKham(code);
            created.setNgayLap(today);
            created.setNgayHetHieuLuc(addWorkingDays(today, 10));
            created.setTrangThaiGui(REFERRAL_PENDING);
            return created;
        });
        if (!REFERRAL_PENDING.equals(row.getTrangThaiGui()) || (row.getNgayHetHieuLuc() != null && row.getNgayHetHieuLuc().isBefore(today))) {
            throw new IllegalStateException("Hồ sơ chuyển tuyến đã gửi hoặc hết hiệu lực.");
        }
        row.setNoiTiepNhan(input.receivingFacility().strip());
        row.setLyDo(input.referralReason().strip());
        row.setTomTatBenhSu(clean(input.medicalHistory()));
        row.setDienBienLamSang(clean(input.clinicalProgress()));
        return referral(referrals.save(row));
    }

    @Transactional
    public ExamDetail complete(AccountPrincipal principal, String code, Completion input) {
        BacSi doctor = context.requireDoctor(principal);
        var link = exams.findAppointmentLink(code, doctor.getIdNguoiDung(), doctor.getMaTram())
                .orElseThrow(DoctorExamService::notFound);
        // Lock the booking before the exam, as in check-in. Read only its code before taking the locks.
        PhieuDangKy appointment = link.getAppointmentCode() == null ? null
                : appointments.lockByCode(link.getAppointmentCode()).orElseThrow(DoctorExamService::notFound);
        PhieuKham exam = owned(doctor, code, true);
        if (EXAM_COMPLETE.equals(exam.getTrangThai()) || (appointment != null && VISITED.equals(appointment.getTrangThai()))) {
            if (!EXAM_COMPLETE.equals(exam.getTrangThai()) || (appointment != null && !VISITED.equals(appointment.getTrangThai()))) {
                throw new IllegalStateException("Trạng thái phiếu khám và lịch hẹn chưa đồng bộ.");
            }
            return detail(exam);
        }
        requireOpen(exam);
        if (appointment != null && !RECEIVED.equals(appointment.getTrangThai())) {
            throw new IllegalStateException("Lịch hẹn chưa được tiếp nhận.");
        }
        requireMeasurements(code);
        requireConclusion(exam);
        if (!Boolean.TRUE.equals(input.confirmed())) throw new IllegalArgumentException("Cần xác nhận hoàn tất phiếu khám.");
        if (prescriptions.findByMaPhieuKham(code).isPresent() == Boolean.TRUE.equals(input.noPrescription())) {
            throw new IllegalStateException("Kiểm tra lại lựa chọn kê đơn thuốc.");
        }
        if (referrals.findByMaPhieuKham(code).isPresent() == Boolean.TRUE.equals(input.noReferral())) {
            throw new IllegalStateException("Kiểm tra lại lựa chọn chuyển tuyến.");
        }
        if (Boolean.TRUE.equals(input.followUpScheduled())) {
            if (input.followUpDate() == null || input.followUpTime() == null
                    || !LocalDateTime.of(input.followUpDate(), input.followUpTime()).isAfter(context.now().toLocalDateTime())) {
                throw new IllegalArgumentException("Chọn ngày và giờ tái khám trong tương lai.");
            }
            LichTaiKham followUp = new LichTaiKham();
            followUp.setMaPhieuKham(code);
            followUp.setNgayTaiKham(input.followUpDate());
            followUp.setGioTaiKham(input.followUpTime());
            followUp.setLoiDan(input.advice().strip());
            followUp.setTrangThai("DA_LEN_LICH");
            followUps.save(followUp);
        }
        exam.setLoiDanSauKham(input.advice().strip());
        exam.setTrangThai(EXAM_COMPLETE);
        if (appointment != null) appointment.setTrangThai(VISITED);
        if (exam.getMaSo() != null) records.findById(exam.getMaSo()).ifPresent(record -> record.setNgayCapNhat(context.now()));
        return detail(exam);
    }

    private ExamDetail detail(PhieuKham exam) {
        String code = exam.getMaPhieuKham();
        var vitalDto = vitals.findById(code).map(row -> new HealthRecordResponse.VitalSigns(
                row.getChieuCaoCM(), row.getCanNangKg(), row.getVongBungCm(), row.getHuyetApTamThu(),
                row.getHuyetApTamTruong(), row.getNhipTim(), row.getNhietDoC(), row.getBmi())).orElse(null);
        var labDtos = labs.findByMaPhieuKhamIn(List.of(code)).stream()
                .map(row -> new HealthRecordResponse.LabResult(row.getTenXetNghiem(), row.getGiaTri(), row.getDonVi(), row.getThoiDiem()))
                .toList();
        var alertDtos = alerts.findByMaPhieuKhamIn(List.of(code)).stream()
                .map(row -> new HealthRecordResponse.HealthAlert(row.getLoaiCanhBao(), row.getThongDiep(),
                        row.getMucNguyCoGoiY(), row.getNgayTao())).toList();
        var followUpDtos = followUps.findByMaPhieuKhamIn(List.of(code)).stream()
                .map(row -> new HealthRecordResponse.FollowUp(row.getNgayTaiKham(), row.getLoiDan(),
                        row.getTrangThai(), row.getGioTaiKham())).toList();
        return new ExamDetail(summary(exam), exam.getMucNguyCoDeXuat(), exam.getLyDoDieuChinh(), exam.getKetLuan(),
                exam.getLoiDanSauKham(), vitalDto, labDtos, alertDtos, prescriptions.findByMaPhieuKham(code).map(this::prescription).orElse(null),
                referrals.findByMaPhieuKham(code).map(this::referral).orElse(null), followUpDtos);
    }

    private HealthRecordResponse.Prescription prescription(DonThuoc prescription) {
        List<ChiTietDonThuoc> rows = lines.findByMaDonThuocIn(List.of(prescription.getMaDonThuoc()));
        Map<String, ThuocBHYT> catalog = medicines.findAllById(rows.stream().map(ChiTietDonThuoc::getMaThuoc).toList())
                .stream().collect(Collectors.toMap(ThuocBHYT::getMaThuoc, Function.identity()));
        var items = rows.stream().map(line -> {
            ThuocBHYT drug = catalog.get(line.getMaThuoc());
            return new HealthRecordResponse.Medicine(line.getMaThuoc(), drug == null ? null : drug.getTenThuoc(),
                    drug == null ? null : drug.getDonViTinh(), line.getSoLuong(), line.getLieuDung(), line.getCachDung(), line.getSoNgay());
        }).toList();
        return new HealthRecordResponse.Prescription(prescription.getMaDonThuoc(), prescription.getNgayKe(),
                prescription.getLoiDan(), prescription.getTrangThai(), items);
    }

    private ExamSummary summary(PhieuKham exam) {
        UUID patientId = exam.getMaSo() == null ? null : records.findById(exam.getMaSo()).map(SoSucKhoe::getIdNguoiDan).orElse(null);
        String patientName = patientId == null ? null : users.findById(patientId).map(NguoiDung::getHoTen).orElse(null);
        return new ExamSummary(exam.getMaPhieuKham(), exam.getMaPhieuDK(), exam.getNgayKham(),
                exam.getMaGoi(), exam.getTrangThai(), exam.getMucNguyCoXacNhan(), patientId, patientName);
    }

    private Referral referral(HoSoChuyenTuyen row) {
        String status = switch (Objects.toString(row.getTrangThaiGui(), "")) {
            case "DA_GUI", "SENT" -> "SENT";
            case "DA_TIEP_NHAN", "ACCEPTED" -> "ACCEPTED";
            case "TU_CHOI", "REJECTED" -> "REJECTED";
            default -> "PENDING";
        };
        return new Referral(row.getMaChuyenTuyen(), row.getMaPhieuKham(), row.getNoiTiepNhan(), row.getLyDo(),
                row.getTomTatBenhSu(), row.getDienBienLamSang(), row.getNgayLap(), row.getNgayHetHieuLuc(), status);
    }

    private LabUpdate updateLabs(String code, Map<String, String> changes) {
        List<KetQuaCanLamSang> current = labs.findByMaPhieuKhamIn(List.of(code));
        Map<String, KetQuaCanLamSang> byName = new HashMap<>();
        current.forEach(row -> byName.putIfAbsent(row.getTenXetNghiem(), row));
        boolean changed = false;
        for (var entry : (changes == null ? Map.<String, String>of() : changes).entrySet()) {
            LabDefinition definition = LABS.get(entry.getKey());
            if (definition == null) throw new IllegalArgumentException("Chỉ số cận lâm sàng không hợp lệ.");
            String value = clean(entry.getValue());
            if (value != null && !"ecg".equals(entry.getKey())) parseLabNumber(value);
            KetQuaCanLamSang row = byName.get(definition.name());
            if (Objects.equals(value, row == null ? null : row.getGiaTri())) continue;
            changed = true;
            if (value == null) {
                labs.delete(row);
                byName.remove(definition.name());
            } else {
                if (row == null) row = new KetQuaCanLamSang();
                row.setTenXetNghiem(definition.name());
                row.setMaPhieuKham(code);
                row.setGiaTri(value);
                row.setDonVi(definition.unit());
                row.setThoiDiem(context.now());
                byName.put(definition.name(), labs.save(row));
            }
        }
        KetQuaCanLamSang glucose = byName.get(LABS.get("fasting-glucose").name());
        BigDecimal fastingGlucose = null;
        if (glucose != null && "mmol/L".equals(glucose.getDonVi()) && glucose.getGiaTri() != null) {
            try {
                fastingGlucose = parseLabNumber(glucose.getGiaTri());
            } catch (IllegalArgumentException ignored) {
                // Older results may be descriptive rather than numeric.
            }
        }
        return new LabUpdate(changed, fastingGlucose);
    }

    private static BigDecimal parseLabNumber(String value) {
        try {
            BigDecimal number = new BigDecimal(value.strip().replace(',', '.'));
            if (number.signum() >= 0 && number.precision() <= 12 && Math.abs((long) number.scale()) <= 8) return number;
        } catch (NumberFormatException ignored) {
            // Report a field validation error for a non-numeric concentration.
        }
        throw new IllegalArgumentException("Kết quả đường huyết và cholesterol phải là số không âm theo mmol/L.");
    }

    private static BigDecimal calculateBmi(Vitals input) {
        if (input.heightCm() == null || input.weightKg() == null) return null;
        BigDecimal bmi = input.weightKg().divide(input.heightCm().movePointLeft(2).pow(2), 2, RoundingMode.HALF_UP);
        if (bmi.precision() > 5) throw new IllegalArgumentException("Kiểm tra lại chiều cao (cm) và cân nặng (kg).");
        return bmi;
    }

    private static boolean sameVitals(SinhHieu saved, Vitals input) {
        return sameNumber(saved.getChieuCaoCM(), input.heightCm()) && sameNumber(saved.getCanNangKg(), input.weightKg())
                && sameNumber(saved.getVongBungCm(), input.waistCm()) && sameNumber(saved.getNhietDoC(), input.temperatureC())
                && Objects.equals(saved.getHuyetApTamThu(), input.systolic()) && Objects.equals(saved.getHuyetApTamTruong(), input.diastolic())
                && Objects.equals(saved.getNhipTim(), input.pulse());
    }

    private static boolean sameNumber(BigDecimal first, BigDecimal second) {
        return first == null ? second == null : second != null && first.compareTo(second) == 0;
    }

    private void requireMeasurements(String code) {
        boolean hasVitals = vitals.findById(code).filter(row -> row.getChieuCaoCM() != null || row.getCanNangKg() != null
                || row.getVongBungCm() != null || row.getHuyetApTamThu() != null || row.getHuyetApTamTruong() != null
                || row.getNhipTim() != null || row.getNhietDoC() != null).isPresent();
        if (!hasVitals && labs.findByMaPhieuKhamIn(List.of(code)).isEmpty()) {
            throw new IllegalStateException("Cần lưu ít nhất một chỉ số trước khi xác nhận kết luận.");
        }
    }

    private PhieuKham editable(AccountPrincipal principal, String code) {
        PhieuKham exam = owned(context.requireDoctor(principal), code, true);
        requireOpen(exam);
        return exam;
    }

    private PhieuKham owned(BacSi doctor, String code, boolean lock) {
        return (lock ? exams.lockOwnedExam(code, doctor.getIdNguoiDung(), doctor.getMaTram())
                : exams.findByMaPhieuKhamAndIdBacSiAndMaTram(code, doctor.getIdNguoiDung(), doctor.getMaTram()))
                .orElseThrow(DoctorExamService::notFound);
    }

    private SoSucKhoe record(PhieuKham exam) {
        if (exam.getMaSo() == null) throw notFound();
        return records.findById(exam.getMaSo()).orElseThrow(DoctorExamService::notFound);
    }

    private static void requireOpen(PhieuKham exam) {
        if (!EXAM_OPEN.equals(exam.getTrangThai())) throw new IllegalStateException("Phiếu khám không còn ở trạng thái đang khám.");
    }

    private static void requireConclusion(PhieuKham exam) {
        if (exam.getMucNguyCoXacNhan() == null || clean(exam.getKetLuan()) == null) {
            throw new IllegalStateException("Cần xác nhận mức nguy cơ và kết luận khám.");
        }
    }

    private static LocalDate addWorkingDays(LocalDate start, int workingDays) {
        LocalDate date = start;
        for (int count = 0; count < workingDays; ) {
            date = date.plusDays(1);
            if (date.getDayOfWeek() != DayOfWeek.SATURDAY && date.getDayOfWeek() != DayOfWeek.SUNDAY) count++;
        }
        return date;
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu khám hoặc hồ sơ thuộc phạm vi bác sĩ.");
    }

    private record LabDefinition(String name, String unit) {}
    private record LabUpdate(boolean changed, BigDecimal fastingGlucose) {}
}
