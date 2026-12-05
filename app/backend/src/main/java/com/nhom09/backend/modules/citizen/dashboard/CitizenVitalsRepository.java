package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.model.entity.SinhHieu;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface CitizenVitalsRepository extends JpaRepository<SinhHieu, String> {
    List<SinhHieu> findByMaPhieuKhamIn(Collection<String> examCodes);
}
