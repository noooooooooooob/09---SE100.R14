package com.nhom09.backend.common.identity.user.model;

import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.identity.user.model.enums.AccountStatusConverter;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.model.entity.NguoiDung;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "\"TAIKHOAN\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class Account {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idTaiKhoan\"", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "\"tenDangNhap\"", nullable = false, unique = true, length = 64)
    private String identifier;

    @Column(name = "\"matKhauHash\"", nullable = false, length = 100)
    private String passwordHash;

    @Convert(converter = AccountStatusConverter.class)
    @Column(name = "\"trangThai\"", nullable = false, length = 30)
    private AccountStatus status;

    @Column(name = "\"vaiTro\"", nullable = false, length = 30)
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    private Role role;

    @OneToOne(mappedBy = "taiKhoan", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private NguoiDung nguoiDung;

    public Account(String identifier, String fullName, String passwordHash, Role role) {
        this.identifier = identifier;
        this.passwordHash = passwordHash;
        this.status = AccountStatus.HOAT_DONG;
        this.role = role;
        this.nguoiDung = new NguoiDung(fullName, this);
    }

    public String getFullName() {
        return nguoiDung == null ? null : nguoiDung.getHoTen();
    }

    public boolean isActive() {
        return status == AccountStatus.HOAT_DONG;
    }
}
