package com.nhom09.backend.modules.manager.uc18_manage_screening_packages.repository;

import com.nhom09.backend.common.model.entity.GoiKham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/** Repository riêng cho màn quản lý gói khám (khác CatalogRepository của phần người dân). */
public interface ScreeningPackageRepository extends JpaRepository<GoiKham, String> {

    boolean existsByTenGoiIgnoreCase(String tenGoi);

    boolean existsByTenGoiIgnoreCaseAndMaGoiNot(String tenGoi, String maGoi);

    @Query("SELECT g.maGoi FROM GoiKham g")
    List<String> findAllCodes();

    /** :pattern đã được service chuyển thành chữ thường, bọc %...% và escape bằng '!'. */
    @Query("""
            SELECT g FROM GoiKham g
            WHERE LOWER(g.tenGoi) LIKE :pattern ESCAPE '!'
               OR LOWER(g.maGoi) LIKE :pattern ESCAPE '!'
            ORDER BY g.maGoi ASC
            """)
    List<GoiKham> search(@Param("pattern") String pattern);
}
