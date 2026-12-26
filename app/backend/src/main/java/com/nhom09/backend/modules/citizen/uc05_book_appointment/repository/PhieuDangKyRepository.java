package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.PhieuDangKy;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhieuDangKyRepository extends JpaRepository<PhieuDangKy, String> {
    List<PhieuDangKy> findByIdNguoiDanOrderByNgayTaoDesc(UUID idNguoiDan);
    Optional<PhieuDangKy> findByMaPhieuDKAndIdNguoiDan(String maPhieuDK, UUID idNguoiDan);
    boolean existsByIdNguoiDanAndTrangThaiIn(UUID idNguoiDan, List<String> trangThais);
    boolean existsByIdCaKham(UUID idCaKham);

    @Query("select distinct p.idCaKham from PhieuDangKy p where p.idCaKham in :ids")
    List<UUID> findReferencedShiftIds(Collection<UUID> ids);

    List<PhieuDangKy> findByIdCaKhamInAndTrangThaiIn(Collection<UUID> shiftIds, Collection<String> statuses);

    @Query("""
        select p.maPhieuDK from PhieuDangKy p
        where p.idNguoiDan = :citizenId and p.idCaKham in :shiftIds and p.trangThai in :statuses
        """)
    List<String> findCodesForReception(UUID citizenId, Collection<UUID> shiftIds, Collection<String> statuses);

    @Query("select p.maPhieuDK from PhieuDangKy p where p.maQRHenKham = :qr")
    Optional<String> findCodeByQr(String qr);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuDangKy p where p.maPhieuDK = :code")
    Optional<PhieuDangKy> lockByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuDangKy p where p.maPhieuDK = :code and p.idNguoiDan = :citizenId")
    Optional<PhieuDangKy> lockOwnedBooking(String code, UUID citizenId);

    @Query("""
        select coalesce(max(p.soThuTu), 0) from PhieuDangKy p, CaKham c
        where c.idCaKham = p.idCaKham and c.maTram = :stationCode and c.ngayKham = :date
        """)
    int maxQueueNumber(String stationCode, LocalDate date);

    @Query("""
        select count(p) from PhieuDangKy p, CaKham c
        where p.idCaKham = c.idCaKham and p.idNguoiDan = :citizenId and p.maPhieuDK <> :code
          and p.laKhamMienPhi = true and c.ngayKham between :start and :end and p.trangThai in :states
        """)
    long countOtherVisitsInYear(UUID citizenId, String code, LocalDate start, LocalDate end, Collection<String> states);
}
