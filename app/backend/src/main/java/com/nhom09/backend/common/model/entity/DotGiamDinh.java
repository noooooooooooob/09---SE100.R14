package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;

@Entity
@Table(name = "\"DOTGIAMDINH\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class DotGiamDinh {
    @Id
    @Column(name = "\"maDot\"", nullable = false)
    private String maDot;

    @Column(name = "\"kyGiamDinh\"", nullable = true)
    private String kyGiamDinh;

    @Column(name = "\"ngayBatDau\"", nullable = true)
    private LocalDate ngayBatDau;

    @Column(name = "\"ngayKetThuc\"", nullable = true)
    private LocalDate ngayKetThuc;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"idQuanLy\"", nullable = true)
    private UUID idQuanLy;

}
