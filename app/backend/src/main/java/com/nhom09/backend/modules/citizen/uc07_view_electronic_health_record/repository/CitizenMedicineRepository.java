package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.ThuocBHYT;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import java.util.Collection;
import java.util.List;
public interface CitizenMedicineRepository extends JpaRepository<ThuocBHYT, String> {
    List<ThuocBHYT> findByMaThuocIn(Collection<String> medicineCodes);
    List<ThuocBHYT> findByDuocPhepKeTrueAndTenThuocContainingIgnoreCaseOrderByTenThuocAscMaThuocAsc(
            String name, Pageable pageable);
}
