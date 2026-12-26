package com.nhom09.backend.common.identity.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class JwtService {
    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String base64Secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        byte[] keyBytes = Decoders.BASE64.decode(base64Secret);
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("JWT_SECRET must decode to at least 32 bytes");
        }
        if (expirationMs <= 0) {
            throw new IllegalArgumentException("JWT expiration must be positive");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    // Track active and explicitly revoked manager sessions so restarts do not log managers out.
    private final ConcurrentHashMap<UUID, String> managerSessions = new ConcurrentHashMap<>();
    private final Set<String> revokedManagerSessions = ConcurrentHashMap.newKeySet();

    public String generateToken(String subject) {
        return sign(subject, null);
    }

    public String generateManagerToken(String subject, UUID accountId) {
        return sign(subject, managerSessions.computeIfAbsent(accountId, ignored -> UUID.randomUUID().toString()));
    }

    public void endManagerSessions(UUID accountId) {
        String removed = managerSessions.remove(accountId);
        if (removed != null) {
            revokedManagerSessions.add(removed);
        }
    }

    public boolean validManagerSession(UUID accountId, Claims claims) {
        Object session = claims.get("managerSession");
        if (!(session instanceof String sessionId)) {
            return false;
        }
        if (revokedManagerSessions.contains(sessionId)) {
            return false;
        }
        String expected = managerSessions.get(accountId);
        return expected == null || expected.equals(sessionId);
    }

    private String sign(String subject, String session) {
        Instant now = Instant.now();
        var builder = Jwts.builder()
                .subject(subject)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(expirationMs)));
        if (session != null) builder.id(UUID.randomUUID().toString()).claim("managerSession", session);
        return builder.signWith(signingKey).compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extractSubject(String token) {
        return parse(token).getSubject();
    }

    public long getExpirationSeconds() {
        return expirationMs / 1000;
    }
}
