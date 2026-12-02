package com.nhom09.backend.common.identity.user.model.enums;

public enum Role {
    NGUOI_DAN,
    BAC_SI,
    QUAN_LY;

    public String asAuthority() {
        return "ROLE_" + name();
    }
}