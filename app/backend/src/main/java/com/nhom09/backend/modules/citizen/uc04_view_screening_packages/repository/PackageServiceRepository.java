package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository;

import com.nhom09.backend.common.model.entity.ChiDinhGoiKham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;

public interface PackageServiceRepository extends JpaRepository<ChiDinhGoiKham, String> {
    @Query("select c from ChiDinhGoiKham c where c.maGoi in :codes and c.dangApDung = true order by c.maChiDinh")
    List<ChiDinhGoiKham> findByMaGoiInOrderByMaChiDinhAsc(@Param("codes") Collection<String> codes);
}
