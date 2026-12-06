package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.CaKham;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface CaKhamRepository extends JpaRepository<CaKham, UUID> {
    List<CaKham> findByMaTramAndNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(
            String maTram, LocalDate ngayKham
    );

    List<CaKham> findByMaTramAndNgayKhamOrderByGioBatDauAsc(String maTram, LocalDate ngayKham);

    List<CaKham> findByIdBacSiAndNgayKhamOrderByIdCaKham(UUID idBacSi, LocalDate ngayKham);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CaKham c where c.idCaKham = :id")
    java.util.Optional<CaKham> findByIdForUpdate(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CaKham c where c.idBacSi = :doctorId and c.ngayKham = :date order by c.idCaKham")
    List<CaKham> findByDoctorAndDateForUpdate(@Param("doctorId") UUID doctorId, @Param("date") LocalDate date);
}
