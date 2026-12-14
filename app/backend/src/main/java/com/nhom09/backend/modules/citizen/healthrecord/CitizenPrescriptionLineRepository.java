package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.ChiTietDonThuoc;
import com.nhom09.backend.common.model.entity.ChiTietDonThuocId;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
public interface CitizenPrescriptionLineRepository extends JpaRepository<ChiTietDonThuoc, ChiTietDonThuocId> {
    List<ChiTietDonThuoc> findByMaDonThuocIn(Collection<String> prescriptionCodes);
}
