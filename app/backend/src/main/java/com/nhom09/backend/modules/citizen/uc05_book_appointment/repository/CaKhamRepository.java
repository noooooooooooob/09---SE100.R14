package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.CaKham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface CaKhamRepository extends JpaRepository<CaKham, UUID> {
    List<CaKham> findByMaTramAndNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(
            String maTram, LocalDate ngayKham
    );
    List<CaKham> findByNgayKhamGreaterThanEqualOrderByNgayKhamAscGioBatDauAsc(LocalDate ngayKham);

    List<CaKham> findByIdBacSiAndMaTramAndNgayKhamOrderByGioBatDauAsc(UUID doctorId, String stationCode, LocalDate date);
}
