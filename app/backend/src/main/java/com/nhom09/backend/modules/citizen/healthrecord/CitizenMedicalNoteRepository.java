package com.nhom09.backend.modules.citizen.healthrecord;
import com.nhom09.backend.common.model.entity.ThongTinYTe;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;
public interface CitizenMedicalNoteRepository extends JpaRepository<ThongTinYTe, UUID> {
    List<ThongTinYTe> findByMaSoOrderByNgayGhiNhanDesc(String maSo);
}
