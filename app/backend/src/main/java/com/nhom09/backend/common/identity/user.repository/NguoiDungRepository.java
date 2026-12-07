package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.model.entity.NguoiDung;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface NguoiDungRepository extends JpaRepository<NguoiDung, UUID> {
    boolean existsBySoDienThoai(String soDienThoai);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select n from NguoiDung n where n.idNguoiDung = :id")
    Optional<NguoiDung> findByIdForUpdate(@Param("id") UUID id);

    boolean existsBySoDienThoaiAndIdNguoiDungNot(String soDienThoai, UUID idNguoiDung);
}
