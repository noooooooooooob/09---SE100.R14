package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Entity
@Table(name = "\"KETQUAGIAMDINH\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class KetQuaGiamDinh {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"maKetQua\"", nullable = false)
    private UUID maKetQua;

    @Column(name = "\"biGanCo\"", nullable = true)
    private Boolean biGanCo;

    @Column(name = "\"lyDoGanCo\"", nullable = true)
    private String lyDoGanCo;

    @Column(name = "\"ketQua\"", nullable = true)
    private String ketQua;

    @Column(name = "\"lyDoXuatToan\"", nullable = true)
    private String lyDoXuatToan;

    @Column(name = "\"maDot\"", nullable = true)
    private String maDot;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

    @Column(name = "\"maQuyetToan\"", nullable = true)
    private String maQuyetToan;

}
