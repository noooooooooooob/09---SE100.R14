package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.KetQuaCanLamSang;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
public interface CitizenLabResultRepository extends JpaRepository<KetQuaCanLamSang, UUID> {
    List<KetQuaCanLamSang> findByMaPhieuKhamIn(Collection<String> examCodes);
}
