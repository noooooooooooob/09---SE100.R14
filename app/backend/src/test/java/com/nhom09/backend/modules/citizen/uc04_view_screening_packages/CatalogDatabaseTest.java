package com.nhom09.backend.modules.citizen.uc04_view_screening_packages;

import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.CatalogRepository;
import com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository.PackageServiceRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertNotNull;

/** Opt-in read-only schema check; use local credentials with Flyway disabled and ddl-auto=validate. */
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_CATALOG_DB_CHECK", matches = "true")
@Transactional(readOnly = true)
class CatalogDatabaseTest {
    @Autowired CatalogRepository packages;
    @Autowired PackageServiceRepository instructions;
    @Test void catalogMappingsAndInstructionQueryWorkWithTheConfiguredDatabase() {
        assertNotNull(packages.findAll());
        assertNotNull(instructions.findByMaGoiInOrderByMaChiDinhAsc(List.of("__UC04_READ_ONLY_CHECK__")));
    }
}
