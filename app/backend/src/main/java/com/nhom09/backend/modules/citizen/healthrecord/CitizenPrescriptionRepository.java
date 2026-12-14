package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.DonThuoc;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
public interface CitizenPrescriptionRepository extends JpaRepository<DonThuoc, String> {
    List<DonThuoc> findByMaPhieuKhamIn(Collection<String> examCodes);
}
