package com.nhom09.backend.common.identity.user.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "\"PHIENDANGNHAP\"", schema = "public")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AccountSession {
    @Id
    @Column(name = "\"idPhien\"", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "\"idTaiKhoan\"", nullable = false, updatable = false)
    private UUID accountId;

    @Column(name = "\"hetHan\"", nullable = false, updatable = false)
    private Instant expiresAt;

    public AccountSession(UUID id, UUID accountId, Instant expiresAt) {
        this.id = id;
        this.accountId = accountId;
        this.expiresAt = expiresAt;
    }
}
