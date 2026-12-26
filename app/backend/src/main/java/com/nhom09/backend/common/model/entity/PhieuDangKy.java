package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"PHIEUDANGKY\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class PhieuDangKy {
    @Id
    @Column(name = "\"maPhieuDK\"", nullable = false)
    private String maPhieuDK;

    @Column(name = "\"maQRHenKham\"", nullable = true)
    private String maQRHenKham;

    @Column(name = "\"ngayTao\"", nullable = true)
    private OffsetDateTime ngayTao;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"soThuTu\"", nullable = true)
    private Integer soThuTu;

    @Column(name = "\"idNguoiDan\"", nullable = true)
    private UUID idNguoiDan;

    @Column(name = "\"maGoi\"", nullable = true)
    private String maGoi;

    @Column(name = "\"idCaKham\"", nullable = true)
    private UUID idCaKham;

    @Column(name = "\"maChiTieu\"", nullable = true)
    private UUID maChiTieu;

    @Column(name = "\"laKhamMienPhi\"", nullable = false)
    private boolean laKhamMienPhi;

}
