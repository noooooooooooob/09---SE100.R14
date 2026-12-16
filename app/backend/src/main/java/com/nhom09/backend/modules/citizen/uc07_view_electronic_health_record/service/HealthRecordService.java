package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.service;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository.*;

import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class HealthRecordService {
    private final SoSucKhoeRepository records;
    private final NguoiDungRepository users;
    private final NguoiDanRepository citizens;
    private final CitizenMedicalNoteRepository notes;
    private final CitizenImmunizationRepository immunizations;
    private final CitizenHealthExamRepository exams;
    private final CitizenExamVitalsRepository vitals;
    private final CitizenLabResultRepository labResults;
    private final CitizenHealthAlertRepository alerts;
    private final CitizenPrescriptionRepository prescriptions;
    private final CitizenPrescriptionLineRepository prescriptionLines;
    private final CitizenMedicineRepository medicines;
    private final CitizenFollowUpRepository followUps;

    public HealthRecordService(SoSucKhoeRepository records, NguoiDungRepository users,
            NguoiDanRepository citizens, CitizenMedicalNoteRepository notes,
            CitizenImmunizationRepository immunizations, CitizenHealthExamRepository exams,
            CitizenExamVitalsRepository vitals, CitizenLabResultRepository labResults,
            CitizenHealthAlertRepository alerts, CitizenPrescriptionRepository prescriptions,
            CitizenPrescriptionLineRepository prescriptionLines, CitizenMedicineRepository medicines,
            CitizenFollowUpRepository followUps) {
        this.records = records; this.users = users; this.citizens = citizens; this.notes = notes;
        this.immunizations = immunizations; this.exams = exams; this.vitals = vitals;
        this.labResults = labResults; this.alerts = alerts; this.prescriptions = prescriptions;
        this.prescriptionLines = prescriptionLines; this.medicines = medicines; this.followUps = followUps;
    }

    public HealthRecordResponse getMyRecord(UUID citizenId) {
        if (citizenId == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa liên kết hồ sơ Người dân.");
        var citizen = citizens.findById(citizenId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ Người dân."));
        var user = users.findById(citizenId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thông tin định danh."));
        var record = records.findByIdNguoiDan(citizenId).orElse(null);
        if (record == null) {
            return new HealthRecordResponse(null, null, null, null,
                    new HealthRecordResponse.Demographics(user.getHoTen(), user.getNgaySinh(),
                            user.getGioiTinh() == null ? null : user.getGioiTinh().name(), maskCccd(citizen.getCccd()),
                            user.getSoDienThoai(), citizen.getNhomDoiTuong()), List.of(), List.of(), List.of());
        }

        List<PhieuKham> examRows = exams.findByMaSoOrderByNgayKhamDesc(record.getMaSo()).stream()
                .filter(HealthRecordService::isCompleted)
                .toList();
        List<String> examCodes = examRows.stream().map(PhieuKham::getMaPhieuKham).filter(Objects::nonNull).toList();
        if (examCodes.isEmpty()) return responseWithoutExams(citizen, user, record);

        Map<String, SinhHieu> vitalByExam = vitals.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.toMap(SinhHieu::getMaPhieuKham, Function.identity(), (a, b) -> a));
        Map<String, List<KetQuaCanLamSang>> labsByExam = labResults.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.groupingBy(KetQuaCanLamSang::getMaPhieuKham));
        Map<String, List<CanhBao>> alertsByExam = alerts.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.groupingBy(CanhBao::getMaPhieuKham));
        Map<String, List<DonThuoc>> prescriptionsByExam = prescriptions.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.groupingBy(DonThuoc::getMaPhieuKham));
        List<String> prescriptionCodes = prescriptionsByExam.values().stream().flatMap(Collection::stream)
                .map(DonThuoc::getMaDonThuoc).filter(Objects::nonNull).distinct().toList();
        Map<String, List<ChiTietDonThuoc>> linesByPrescription = prescriptionCodes.isEmpty() ? Map.of()
                : prescriptionLines.findByMaDonThuocIn(prescriptionCodes).stream()
                    .collect(Collectors.groupingBy(ChiTietDonThuoc::getMaDonThuoc));
        List<String> medicineCodes = linesByPrescription.values().stream().flatMap(Collection::stream)
                .map(ChiTietDonThuoc::getMaThuoc).filter(Objects::nonNull).distinct().toList();
        Map<String, ThuocBHYT> medicineByCode = medicineCodes.isEmpty() ? Map.of()
                : medicines.findByMaThuocIn(medicineCodes).stream().collect(Collectors.toMap(ThuocBHYT::getMaThuoc, Function.identity(), (a, b) -> a));
        Map<String, List<LichTaiKham>> followUpsByExam = followUps.findByMaPhieuKhamIn(examCodes).stream()
                .collect(Collectors.groupingBy(LichTaiKham::getMaPhieuKham));

        List<HealthRecordResponse.Exam> examDtos = examRows.stream().map(exam -> {
            SinhHieu vital = vitalByExam.get(exam.getMaPhieuKham());
            var vitalDto = vital == null ? null : new HealthRecordResponse.VitalSigns(vital.getChieuCaoCM(), vital.getCanNangKg(),
                    vital.getVongBungCm(), vital.getHuyetApTamThu(), vital.getHuyetApTamTruong(), vital.getNhipTim(),
                    vital.getNhietDoC(), calculateBmi(vital));
            List<HealthRecordResponse.LabResult> labDtos = labsByExam.getOrDefault(exam.getMaPhieuKham(), List.of()).stream()
                    .map(item -> new HealthRecordResponse.LabResult(item.getTenXetNghiem(), item.getGiaTri(), item.getDonVi(), item.getThoiDiem())).toList();
            List<HealthRecordResponse.HealthAlert> alertDtos = alertsByExam.getOrDefault(exam.getMaPhieuKham(), List.of()).stream()
                    .map(item -> new HealthRecordResponse.HealthAlert(item.getLoaiCanhBao(), item.getThongDiep(), item.getMucNguyCoGoiY(), item.getNgayTao())).toList();
            List<HealthRecordResponse.Prescription> rxDtos = prescriptionsByExam.getOrDefault(exam.getMaPhieuKham(), List.of()).stream().map(rx -> {
                List<HealthRecordResponse.Medicine> medicineDtos = linesByPrescription.getOrDefault(rx.getMaDonThuoc(), List.of()).stream().map(line -> {
                    ThuocBHYT medicine = medicineByCode.get(line.getMaThuoc());
                    return new HealthRecordResponse.Medicine(line.getMaThuoc(), medicine == null ? line.getMaThuoc() : medicine.getTenThuoc(),
                            medicine == null ? null : medicine.getDonViTinh(), line.getSoLuong(), line.getLieuDung(), line.getCachDung(), line.getSoNgay());
                }).toList();
                return new HealthRecordResponse.Prescription(rx.getMaDonThuoc(), rx.getNgayKe(), rx.getLoiDan(), rx.getTrangThai(), medicineDtos);
            }).toList();
            List<HealthRecordResponse.FollowUp> followUpDtos = followUpsByExam.getOrDefault(exam.getMaPhieuKham(), List.of()).stream()
                    .map(item -> new HealthRecordResponse.FollowUp(item.getNgayTaiKham(), item.getLoiDan(), item.getTrangThai(),
                            item.getGioTaiKham())).toList();
            return new HealthRecordResponse.Exam(exam.getMaPhieuKham(), exam.getNgayKham(), exam.getChanDoanSoBo(),
                    exam.getMucNguyCoXacNhan(), exam.getKetLuan(), exam.getTrangThai(), vitalDto, labDtos, alertDtos, rxDtos,
                    followUpDtos, exam.getLoiDanSauKham());
        }).toList();

        return new HealthRecordResponse(record.getMaSo(), record.getNhomMau(), record.getNgayKhoiTao(), record.getNgayCapNhat(),
                demographics(citizen, user), notes.findByMaSoOrderByNgayGhiNhanDesc(record.getMaSo()).stream()
                    .map(item -> new HealthRecordResponse.MedicalNote(item.getLoaiThongTin(), item.getNoiDung(), item.getNgayGhiNhan())).toList(),
                immunizations.findByMaSoOrderByNgayTiemDesc(record.getMaSo()).stream()
                    .map(item -> new HealthRecordResponse.Immunization(item.getTenVacXin(), item.getNgayTiem(), item.getSoMui())).toList(),
                examDtos);
    }

    private HealthRecordResponse responseWithoutExams(NguoiDan citizen, NguoiDung user, SoSucKhoe record) {
        return new HealthRecordResponse(record.getMaSo(), record.getNhomMau(), record.getNgayKhoiTao(), record.getNgayCapNhat(),
                demographics(citizen, user), notes.findByMaSoOrderByNgayGhiNhanDesc(record.getMaSo()).stream()
                    .map(item -> new HealthRecordResponse.MedicalNote(item.getLoaiThongTin(), item.getNoiDung(), item.getNgayGhiNhan())).toList(),
                immunizations.findByMaSoOrderByNgayTiemDesc(record.getMaSo()).stream()
                    .map(item -> new HealthRecordResponse.Immunization(item.getTenVacXin(), item.getNgayTiem(), item.getSoMui())).toList(), List.of());
    }

    private HealthRecordResponse.Demographics demographics(NguoiDan citizen, NguoiDung user) {
        return new HealthRecordResponse.Demographics(user.getHoTen(), user.getNgaySinh(),
                user.getGioiTinh() == null ? null : user.getGioiTinh().name(), maskCccd(citizen.getCccd()),
                user.getSoDienThoai(), citizen.getNhomDoiTuong());
    }

    private String maskCccd(String value) {
        return value == null || value.length() < 4 ? null : "••••••••" + value.substring(value.length() - 4);
    }

    private static boolean isCompleted(PhieuKham exam) {
        String normalized = Normalizer.normalize(Objects.toString(exam.getTrangThai(), ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").strip().toUpperCase(Locale.ROOT).replace('Đ', 'D').replace(' ', '_');
        return Set.of("HOAN_TAT", "DA_KHAM", "COMPLETED").contains(normalized);
    }

    private BigDecimal calculateBmi(SinhHieu vital) {
        if (vital.getCanNangKg() == null || vital.getChieuCaoCM() == null || vital.getChieuCaoCM().signum() <= 0) return vital.getBmi();
        return vital.getCanNangKg().divide(vital.getChieuCaoCM().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP).pow(2), 1, RoundingMode.HALF_UP);
    }
}
