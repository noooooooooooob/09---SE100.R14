package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.LichTaiKham;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
public interface CitizenFollowUpRepository extends JpaRepository<LichTaiKham, UUID> {
    List<LichTaiKham> findByMaPhieuKhamIn(Collection<String> examCodes);
}
