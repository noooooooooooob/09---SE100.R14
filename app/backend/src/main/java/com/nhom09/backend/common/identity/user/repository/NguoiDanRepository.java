package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.model.entity.NguoiDan;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface NguoiDanRepository extends JpaRepository<NguoiDan, UUID> {
    boolean existsByCccd(String cccd);
    Optional<NguoiDan> findByCccd(String cccd);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select n from NguoiDan n where n.idNguoiDung = :id")
    Optional<NguoiDan> lockById(UUID id);
}
