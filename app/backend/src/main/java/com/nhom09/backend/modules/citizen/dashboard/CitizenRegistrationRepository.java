package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.model.entity.PhieuDangKy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CitizenRegistrationRepository extends JpaRepository<PhieuDangKy, String> {
    List<PhieuDangKy> findByIdNguoiDan(UUID idNguoiDan);
}
