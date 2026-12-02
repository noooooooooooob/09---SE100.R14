package com.nhom09.backend.common.identity.user.repository;

import com.nhom09.backend.common.identity.user.model.Account;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {
    @EntityGraph(attributePaths = "nguoiDung")
    Optional<Account> findByIdentifier(String identifier);
    boolean existsByIdentifier(String identifier);
}
