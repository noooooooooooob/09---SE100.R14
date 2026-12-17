package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.CaKham;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CaKhamRepository extends JpaRepository<CaKham, UUID> {
    List<CaKham> findByMaTramAndNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(
            String maTram, LocalDate ngayKham
    );
    List<CaKham> findByNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(LocalDate ngayKham);

    List<CaKham> findByIdBacSiAndMaTramAndNgayKhamOrderByGioBatDauAsc(UUID doctorId, String stationCode, LocalDate date);

    @Query("""
        select c from CaKham c where c.ngayKham = :date
          and (:stationCode = '' or c.maTram = :stationCode)
        order by c.gioBatDau, c.gioKetThuc, c.idCaKham
        """)
    List<CaKham> findForManagement(LocalDate date, String stationCode);

    List<CaKham> findByIdBacSiAndNgayKhamAndGioBatDauLessThanAndGioKetThucGreaterThan(
            UUID doctorId, LocalDate date, LocalTime endTime, LocalTime startTime);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CaKham c where c.idCaKham = :id")
    Optional<CaKham> lockById(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CaKham c where c.idCaKham in :ids order by c.idCaKham")
    List<CaKham> lockByIds(Collection<UUID> ids);
}
