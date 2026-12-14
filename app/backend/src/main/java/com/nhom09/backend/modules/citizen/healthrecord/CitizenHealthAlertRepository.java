package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.CanhBao;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
public interface CitizenHealthAlertRepository extends JpaRepository<CanhBao, UUID> {
    List<CanhBao> findByMaPhieuKhamIn(Collection<String> examCodes);
}
