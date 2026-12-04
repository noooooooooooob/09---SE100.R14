package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.model.entity.NguoiDan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface NguoiDanRepository extends JpaRepository<NguoiDan, UUID> {
    boolean existsByCccd(String cccd);
    Optional<NguoiDan> findByCccd(String cccd);
}
