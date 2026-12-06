package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.ChiTieuKham;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChiTieuKhamRepository extends JpaRepository<ChiTieuKham, UUID> {
    List<ChiTieuKham> findByMaTram(String maTram);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ChiTieuKham c where c.maTram = :stationId and c.kyApDung = :period order by c.maChiTieu")
    List<ChiTieuKham> findByStationAndPeriodForUpdate(
            @Param("stationId") String stationId,
            @Param("period") String period
    );
}
