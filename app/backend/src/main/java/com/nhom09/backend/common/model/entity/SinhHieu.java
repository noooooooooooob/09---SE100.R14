package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "\"SINHHIEU\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class SinhHieu {
    @Id
    @Column(name = "\"maPhieuKham\"", nullable = false)
    private String maPhieuKham;

    @Column(name = "\"chieuCaoCM\"", nullable = true)
    private BigDecimal chieuCaoCM;

    @Column(name = "\"canNangKg\"", nullable = true)
    private BigDecimal canNangKg;

    @Column(name = "\"vongBungCm\"", nullable = true)
    private BigDecimal vongBungCm;

    @Column(name = "\"huyetApTamThu\"", nullable = true)
    private Integer huyetApTamThu;

    @Column(name = "\"huyetApTamTruong\"", nullable = true)
    private Integer huyetApTamTruong;

    @Column(name = "\"nhipTim\"", nullable = true)
    private Integer nhipTim;

    @Column(name = "\"nhietDoC\"", nullable = true)
    private BigDecimal nhietDoC;

    @Column(name = "\"bmi\"", nullable = true)
    private BigDecimal bmi;

}
