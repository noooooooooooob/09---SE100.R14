package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.LichSuTiemChung;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;
public interface CitizenImmunizationRepository extends JpaRepository<LichSuTiemChung, UUID> {
    List<LichSuTiemChung> findByMaSoOrderByNgayTiemDesc(String maSo);
}
