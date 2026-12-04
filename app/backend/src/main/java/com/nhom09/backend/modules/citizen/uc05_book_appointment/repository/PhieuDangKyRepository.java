package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.PhieuDangKy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PhieuDangKyRepository extends JpaRepository<PhieuDangKy, String> {
    List<PhieuDangKy> findByIdNguoiDanOrderByNgayTaoDesc(UUID idNguoiDan);
    Optional<PhieuDangKy> findByMaPhieuDKAndIdNguoiDan(String maPhieuDK, UUID idNguoiDan);
    boolean existsByIdNguoiDanAndTrangThaiIn(UUID idNguoiDan, List<String> trangThais);
}