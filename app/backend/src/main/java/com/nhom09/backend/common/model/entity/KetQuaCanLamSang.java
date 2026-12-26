package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"KETQUACANLAMSANG\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class KetQuaCanLamSang {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idKetQua\"", nullable = false)
    private UUID idKetQua;

    @Column(name = "\"tenXetNghiem\"", nullable = true)
    private String tenXetNghiem;

    @Column(name = "\"giaTri\"", nullable = true)
    private String giaTri;

    @Column(name = "\"donVi\"", nullable = true)
    private String donVi;

    @Column(name = "\"thoiDiem\"", nullable = true)
    private OffsetDateTime thoiDiem;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

    @Column(name = "\"maChiDinh\"", length = 64)
    private String maChiDinh;

    @Column(name = "\"maThanhPhan\"", length = 40)
    private String maThanhPhan;

}
