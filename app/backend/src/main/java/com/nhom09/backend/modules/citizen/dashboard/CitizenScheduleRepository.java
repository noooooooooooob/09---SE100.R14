package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.model.entity.CaKham;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.UUID;

public interface CitizenScheduleRepository extends JpaRepository<CaKham, UUID> {
    java.util.List<CaKham> findByIdCaKhamIn(Collection<UUID> ids);
}
