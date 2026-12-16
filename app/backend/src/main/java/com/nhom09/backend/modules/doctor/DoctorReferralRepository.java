package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.entity.HoSoChuyenTuyen;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface DoctorReferralRepository extends JpaRepository<HoSoChuyenTuyen, String> {
    Optional<HoSoChuyenTuyen> findByMaPhieuKham(String examCode);

    @Query("""
        select r from HoSoChuyenTuyen r, PhieuKham e
        where r.maPhieuKham = e.maPhieuKham and e.idBacSi = :doctorId and e.maTram = :stationCode
        order by r.ngayLap desc, r.maChuyenTuyen desc
        """)
    Page<HoSoChuyenTuyen> findOwned(UUID doctorId, String stationCode, Pageable pageable);

    @Query("""
        select r from HoSoChuyenTuyen r, PhieuKham e
        where r.maPhieuKham = e.maPhieuKham and e.idBacSi = :doctorId and e.maTram = :stationCode
          and r.maChuyenTuyen = :code
        """)
    Optional<HoSoChuyenTuyen> findOwnedByCode(String code, UUID doctorId, String stationCode);
}
