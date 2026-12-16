package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.model.entity.TheBHYT;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

public interface CitizenInsuranceRepository extends JpaRepository<TheBHYT, String> {
    List<TheBHYT> findByIdNguoiDan(UUID idNguoiDan);
    List<TheBHYT> findByIdNguoiDanIn(Collection<UUID> patientIds);
}
