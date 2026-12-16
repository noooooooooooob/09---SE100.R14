package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.CanhBao;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
public interface CitizenHealthAlertRepository extends JpaRepository<CanhBao, UUID> {
    List<CanhBao> findByMaPhieuKhamIn(Collection<String> examCodes);
}
