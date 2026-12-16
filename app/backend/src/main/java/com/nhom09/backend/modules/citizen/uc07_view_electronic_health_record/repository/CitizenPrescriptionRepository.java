package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.DonThuoc;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
public interface CitizenPrescriptionRepository extends JpaRepository<DonThuoc, String> {
    List<DonThuoc> findByMaPhieuKhamIn(Collection<String> examCodes);
    Optional<DonThuoc> findByMaPhieuKham(String examCode);
}
