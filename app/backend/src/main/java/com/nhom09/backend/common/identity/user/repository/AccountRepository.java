package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.identity.user.model.Account;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {
    @EntityGraph(attributePaths = "nguoiDung")
    Optional<Account> findByIdentifier(String identifier);

    String LOGIN_LOOKUP = """
            FROM Account a
            LEFT JOIN a.nguoiDung nd
            WHERE LOWER(a.identifier) = LOWER(:identifier)
               OR nd.soDienThoai = :phone
               OR nd.soDienThoai = :altPhone
            """;

    @EntityGraph(attributePaths = "nguoiDung")
    @Query("SELECT a " + LOGIN_LOOKUP)
    Optional<Account> findByLoginIdentifier(
            @Param("identifier") String identifier,
            @Param("phone") String phone,
            @Param("altPhone") String altPhone
    );

    @Query("SELECT a.id " + LOGIN_LOOKUP)
    Optional<UUID> findLoginAccountId(
            @Param("identifier") String identifier,
            @Param("phone") String phone,
            @Param("altPhone") String altPhone
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Account a WHERE a.id = :id")
    Optional<Account> findByIdForAuthUpdate(@Param("id") UUID id);

    boolean existsByIdentifier(String identifier);
}
