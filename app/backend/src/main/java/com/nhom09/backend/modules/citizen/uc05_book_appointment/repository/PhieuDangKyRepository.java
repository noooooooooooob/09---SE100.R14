package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.PhieuDangKy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhieuDangKyRepository extends JpaRepository<PhieuDangKy, String> {
    List<PhieuDangKy> findByIdNguoiDanOrderByNgayTaoDesc(UUID idNguoiDan);
    Optional<PhieuDangKy> findByMaPhieuDKAndIdNguoiDan(String maPhieuDK, UUID idNguoiDan);
    boolean existsByIdNguoiDanAndTrangThaiIn(UUID idNguoiDan, List<String> trangThais);

    @Query("select count(p) from PhieuDangKy p, CaKham c " +
            "where p.idCaKham = c.idCaKham and p.idNguoiDan = :citizenId " +
            "and p.trangThai in :statuses and c.ngayKham >= :today")
    long countActiveAppointmentsFromNow(
            @Param("citizenId") UUID citizenId,
            @Param("statuses") List<String> statuses,
            @Param("today") LocalDate today
    );

    @Query("select count(p) from PhieuDangKy p, CaKham c " +
            "where p.idCaKham = c.idCaKham and p.idNguoiDan = :citizenId " +
            "and p.trangThai in :statuses and c.ngayKham >= :fromDate and c.ngayKham < :toDate")
    long countAppointmentsInPeriod(
            @Param("citizenId") UUID citizenId,
            @Param("statuses") List<String> statuses,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

    @Query("select count(p) from PhieuDangKy p, CaKham c " +
            "where p.idCaKham = c.idCaKham and c.idBacSi = :doctorId " +
            "and c.ngayKham = :date and p.trangThai in :statuses")
    long countDoctorAppointmentsOnDate(
            @Param("doctorId") UUID doctorId,
            @Param("date") LocalDate date,
            @Param("statuses") List<String> statuses
    );
}
