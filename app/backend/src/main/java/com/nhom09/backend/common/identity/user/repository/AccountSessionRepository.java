package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.identity.user.model.AccountSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.UUID;

public interface AccountSessionRepository extends JpaRepository<AccountSession, UUID> {
    boolean existsByIdAndAccountIdAndExpiresAtAfter(UUID id, UUID accountId, Instant now);

    @Modifying
    @Query("delete from AccountSession s where s.id = :id and s.accountId = :accountId")
    void revoke(@Param("id") UUID id, @Param("accountId") UUID accountId);

    @Modifying
    @Query("delete from AccountSession s where s.accountId = :accountId")
    void revokeAll(@Param("accountId") UUID accountId);

    @Modifying
    @Query("delete from AccountSession s where s.accountId = :accountId and s.expiresAt <= :now")
    void deleteExpired(@Param("accountId") UUID accountId, @Param("now") Instant now);
}
