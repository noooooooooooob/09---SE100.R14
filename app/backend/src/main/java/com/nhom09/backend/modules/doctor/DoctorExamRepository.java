package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.entity.PhieuKham;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DoctorExamRepository extends JpaRepository<PhieuKham, String> {
    interface AppointmentLink {
        String getExamCode();
        String getAppointmentCode();
    }

    Optional<PhieuKham> findByMaPhieuDK(String code);
    List<PhieuKham> findByMaPhieuDKIn(Collection<String> appointmentCodes);
    Optional<PhieuKham> findByMaPhieuKhamAndIdBacSiAndMaTram(String examCode, UUID doctorId, String stationCode);
    Page<PhieuKham> findByIdBacSiAndMaTramOrderByNgayKhamDescMaPhieuKhamDesc(
            UUID doctorId, String stationCode, Pageable pageable);

    @Query("""
        select p.maPhieuKham as examCode, p.maPhieuDK as appointmentCode from PhieuKham p
        where p.maPhieuKham = :examCode and p.idBacSi = :doctorId and p.maTram = :stationCode
        """)
    Optional<AppointmentLink> findAppointmentLink(String examCode, UUID doctorId, String stationCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select p from PhieuKham p
        where p.maPhieuKham = :examCode and p.idBacSi = :doctorId and p.maTram = :stationCode
        """)
    Optional<PhieuKham> lockOwnedExam(String examCode, UUID doctorId, String stationCode);
}
