package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository;

import com.nhom09.backend.common.model.entity.GoiKham;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CatalogRepository extends JpaRepository<GoiKham, String> {
}
