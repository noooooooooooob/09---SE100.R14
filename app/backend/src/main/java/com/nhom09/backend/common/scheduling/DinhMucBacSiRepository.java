package com.nhom09.backend.common.scheduling;

import com.nhom09.backend.common.model.entity.DinhMucBacSi;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DinhMucBacSiRepository extends JpaRepository<DinhMucBacSi, UUID> {
    Optional<DinhMucBacSi> findByIdBacSiAndNgayKham(UUID idBacSi, LocalDate ngayKham);

    List<DinhMucBacSi> findByNgayKham(LocalDate ngayKham);
}
