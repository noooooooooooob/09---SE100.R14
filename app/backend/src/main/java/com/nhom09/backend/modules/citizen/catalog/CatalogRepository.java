package com.nhom09.backend.modules.citizen.catalog;

import com.nhom09.backend.common.model.entity.GoiKham;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CatalogRepository extends JpaRepository<GoiKham, String> {
}
