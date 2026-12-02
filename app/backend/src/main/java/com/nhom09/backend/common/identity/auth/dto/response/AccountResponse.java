package com.nhom09.backend.common.identity.auth.dto.response;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;

import java.util.UUID;

public record AccountResponse(UUID id, String identifier, String fullName, Role role) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getId(), account.getIdentifier(), account.getFullName(), account.getRole());
    }

    public static AccountResponse from(AccountPrincipal principal) {
        return new AccountResponse(
                principal.getAccountId(), principal.getUsername(), principal.getFullName(), principal.getRole());
    }
}
