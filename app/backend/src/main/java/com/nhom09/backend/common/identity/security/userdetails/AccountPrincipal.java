package com.nhom09.backend.common.identity.security.userdetails;

import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public class AccountPrincipal implements UserDetails {
    private final UUID accountId;
    private final String identifier;
    private final String fullName;
    private final String passwordHash;
    private final Role role;
    private final boolean active;

    public AccountPrincipal(Account account) {
        this.accountId = account.getId();
        this.identifier = account.getIdentifier();
        this.fullName = account.getFullName();
        this.passwordHash = account.getPasswordHash();
        this.role = account.getRole();
        this.active = account.isActive();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.asAuthority()));
    }

    @Override public String getPassword() { return passwordHash; }
    @Override public String getUsername() { return identifier; }
    @Override public boolean isEnabled() { return active; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }

    public UUID getAccountId() { return accountId; }
    public String getFullName() { return fullName; }
    public Role getRole() { return role; }
}
