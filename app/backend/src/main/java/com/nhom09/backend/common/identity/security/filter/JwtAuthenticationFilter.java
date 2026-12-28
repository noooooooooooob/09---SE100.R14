package com.nhom09.backend.common.identity.security.filter;

import com.nhom09.backend.common.identity.auth.service.JwtService;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.security.userdetails.AccountUserDetailsService;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountSessionRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.UUID;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final AccountUserDetailsService userDetailsService;
    private final AccountSessionRepository sessions;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            AccountUserDetailsService userDetailsService,
            AccountSessionRepository sessions
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.sessions = sessions;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authorization.substring("Bearer ".length()).trim();
        try {
            var claims = jwtService.parse(token);
            String identifier = claims.getSubject();
            if (identifier != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                AccountPrincipal principal = (AccountPrincipal)
                        userDetailsService.loadUserByUsername(identifier);
                if (principal.isEnabled() && principal.isAccountNonLocked() && authenticateSession(principal, claims)) {
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    principal, null, principal.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        } catch (JwtException | IllegalArgumentException | UsernameNotFoundException exception) {
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }

    private boolean authenticateSession(AccountPrincipal principal, Claims claims) {
        if (principal.getRole() == Role.QUAN_LY) {
            return jwtService.validManagerSession(principal.getAccountId(), claims);
        }
        String rawId = claims.getId();
        if (rawId == null) return false;
        UUID sessionId = UUID.fromString(rawId);
        if (!sessions.existsByIdAndAccountIdAndExpiresAtAfter(sessionId, principal.getAccountId(), Instant.now())) {
            return false;
        }
        principal.setSessionId(sessionId);
        return true;
    }
}
