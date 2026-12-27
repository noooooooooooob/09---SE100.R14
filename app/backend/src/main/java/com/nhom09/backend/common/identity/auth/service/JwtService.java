package com.nhom09.backend.common.identity.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtBuilder;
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

    public SessionToken generateSessionToken(String subject) {
        UUID sessionId = UUID.randomUUID();
        Instant now = Instant.now();
        Instant expiresAt = now.plusMillis(expirationMs);
        String token = tokenBuilder(subject, now, expiresAt).id(sessionId.toString()).signWith(signingKey).compact();
        return new SessionToken(token, sessionId, expiresAt);
    }

    public String generateManagerToken(String subject, UUID accountId) {
        String session = managerSessions.computeIfAbsent(accountId, ignored -> UUID.randomUUID().toString());
        Instant now = Instant.now();
        return tokenBuilder(subject, now, now.plusMillis(expirationMs))
                .id(UUID.randomUUID().toString()).claim("managerSession", session).signWith(signingKey).compact();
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

    private JwtBuilder tokenBuilder(String subject, Instant now, Instant expiresAt) {
        return Jwts.builder()
                .subject(subject)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt));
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

    public record SessionToken(String token, UUID sessionId, Instant expiresAt) {}
}
