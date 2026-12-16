package com.nhom09.backend.modules.citizen.healthrecord;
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
