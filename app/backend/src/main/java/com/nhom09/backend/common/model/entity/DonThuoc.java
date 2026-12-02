package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "\"DONTHUOC\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class DonThuoc {
    @Id
    @Column(name = "\"maDonThuoc\"", nullable = false)
    private String maDonThuoc;

    @Column(name = "\"ngayKe\"", nullable = true)
    private LocalDate ngayKe;

    @Column(name = "\"loiDan\"", nullable = true)
    private String loiDan;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

}
