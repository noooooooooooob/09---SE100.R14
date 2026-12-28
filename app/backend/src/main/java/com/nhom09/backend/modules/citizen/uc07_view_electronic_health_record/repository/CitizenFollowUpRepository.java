package com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.repository;
import com.nhom09.backend.common.model.entity.LichTaiKham;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
import java.util.Collection;
import java.util.List;
public interface CitizenFollowUpRepository extends JpaRepository<LichTaiKham, UUID> {
    List<LichTaiKham> findByMaPhieuKhamIn(Collection<String> examCodes);

    @Query("""
        select f from LichTaiKham f, PhieuKham e, SoSucKhoe r
        where f.maPhieuKham = e.maPhieuKham and e.maSo = r.maSo and r.idNguoiDan = :citizenId
        order by f.ngayTaiKham asc
        """)
    List<LichTaiKham> findForCitizen(@Param("citizenId") UUID citizenId);
}
