package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.model.entity.SoSucKhoe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SoSucKhoeRepository extends JpaRepository<SoSucKhoe, String> {
    Optional<SoSucKhoe> findByIdNguoiDan(java.util.UUID idNguoiDan);
}
