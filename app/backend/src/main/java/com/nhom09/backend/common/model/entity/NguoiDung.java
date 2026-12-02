package com.nhom09.backend.common.model.entity;

import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.model.enums.Gender;
import com.nhom09.backend.common.model.enums.GenderConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "\"NGUOIDUNG\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class NguoiDung {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idNguoiDung\"", nullable = false, updatable = false)
    private UUID idNguoiDung;

    @Column(name = "\"hoTen\"", nullable = false, length = 120)
    private String hoTen;

    @Column(name = "\"ngaySinh\"")
    private LocalDate ngaySinh;

    @Convert(converter = GenderConverter.class)
    @Column(name = "\"gioiTinh\"", length = 20)
    private Gender gioiTinh;

    @Column(name = "\"soDienThoai\"", length = 20)
    private String soDienThoai;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "\"idTaiKhoan\"", nullable = false, unique = true)
    private Account taiKhoan;

    public NguoiDung(String hoTen, Account taiKhoan) {
        this.hoTen = hoTen;
        this.taiKhoan = taiKhoan;
    }
}
