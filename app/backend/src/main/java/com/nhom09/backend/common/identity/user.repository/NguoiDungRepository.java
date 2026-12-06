package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.model.entity.NguoiDung;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface NguoiDungRepository extends JpaRepository<NguoiDung, UUID> {
    boolean existsBySoDienThoai(String soDienThoai);
    boolean existsBySoDienThoaiAndIdNguoiDungNot(String soDienThoai, UUID idNguoiDung);
}
