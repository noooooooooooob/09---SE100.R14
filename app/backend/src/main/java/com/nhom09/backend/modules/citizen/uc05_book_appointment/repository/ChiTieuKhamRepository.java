package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.ChiTieuKham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChiTieuKhamRepository extends JpaRepository<ChiTieuKham, UUID> {
    List<ChiTieuKham> findByMaTram(String maTram);
}