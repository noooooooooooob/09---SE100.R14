package com.nhom09.backend.modules.citizen.catalog;

import com.nhom09.backend.common.model.entity.ChiDinhGoiKham;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface PackageServiceRepository extends JpaRepository<ChiDinhGoiKham, String> {
    List<ChiDinhGoiKham> findByMaGoiInOrderByMaChiDinhAsc(Collection<String> codes);
}
