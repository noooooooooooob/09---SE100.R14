package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "\"QUYETTOAN\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class QuyetToan {
    @Id
    @Column(name = "\"maQuyetToan\"", nullable = false)
    private String maQuyetToan;

    @Column(name = "\"tongKinhPhi\"", nullable = true)
    private BigDecimal tongKinhPhi;

    @Column(name = "\"phanBHYT\"", nullable = true)
    private BigDecimal phanBHYT;

    @Column(name = "\"phanNganSach\"", nullable = true)
    private BigDecimal phanNganSach;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"maDot\"", nullable = true)
    private String maDot;

}
