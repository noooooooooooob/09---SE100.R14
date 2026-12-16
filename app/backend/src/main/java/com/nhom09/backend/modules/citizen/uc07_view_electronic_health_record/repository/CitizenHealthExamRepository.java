package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.PhieuKham;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface CitizenHealthExamRepository extends JpaRepository<PhieuKham, String> {
    List<PhieuKham> findByMaSoOrderByNgayKhamDesc(String maSo);
}
