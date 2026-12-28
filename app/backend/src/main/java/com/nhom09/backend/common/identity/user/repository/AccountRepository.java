package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.identity.user.model.Account;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {
    @EntityGraph(attributePaths = "nguoiDung")
    Optional<Account> findByIdentifier(String identifier);

    @EntityGraph(attributePaths = "nguoiDung")
    @Query("""
            SELECT a FROM Account a
            LEFT JOIN a.nguoiDung nd
            WHERE LOWER(a.identifier) = LOWER(:identifier)
               OR nd.soDienThoai = :phone
               OR nd.soDienThoai = :altPhone
            """)
    Optional<Account> findByLoginIdentifier(
            @Param("identifier") String identifier,
            @Param("phone") String phone,
            @Param("altPhone") String altPhone
    );

    boolean existsByIdentifier(String identifier);
}
