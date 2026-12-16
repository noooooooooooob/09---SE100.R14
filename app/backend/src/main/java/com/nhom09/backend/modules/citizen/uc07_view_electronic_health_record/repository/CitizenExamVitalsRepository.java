package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.SinhHieu;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
public interface CitizenExamVitalsRepository extends JpaRepository<SinhHieu, String> {
    List<SinhHieu> findByMaPhieuKhamIn(Collection<String> examCodes);
}
