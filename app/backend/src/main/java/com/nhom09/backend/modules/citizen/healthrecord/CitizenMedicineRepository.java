package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.ThuocBHYT;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
public interface CitizenMedicineRepository extends JpaRepository<ThuocBHYT, String> {
    List<ThuocBHYT> findByMaThuocIn(Collection<String> medicineCodes);
}
