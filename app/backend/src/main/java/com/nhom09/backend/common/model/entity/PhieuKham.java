package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"PHIEUKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class PhieuKham {
    @Id
    @Column(name = "\"maPhieuKham\"", nullable = false)
    private String maPhieuKham;

    @Column(name = "\"ngayKham\"", nullable = true)
    private OffsetDateTime ngayKham;

    @Column(name = "\"chanDoanSoBo\"", nullable = true)
    private String chanDoanSoBo;

    @Column(name = "\"mucNguyCoDeXuat\"", nullable = true)
    private Integer mucNguyCoDeXuat;

    @Column(name = "\"mucNguyCoXacNhan\"", nullable = true)
    private Integer mucNguyCoXacNhan;

    @Column(name = "\"ketLuan\"", nullable = true)
    private String ketLuan;

    @Column(name = "\"lyDoDieuChinh\"")
    private String lyDoDieuChinh;

    @Column(name = "\"mucNguyCoNhap\"")
    private Integer mucNguyCoNhap;

    @Column(name = "\"lyDoDieuChinhNhap\"")
    private String lyDoDieuChinhNhap;

    @Column(name = "\"ketLuanNhap\"")
    private String ketLuanNhap;

    @Column(name = "\"loiDanSauKham\"")
    private String loiDanSauKham;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"maPhieuDK\"", nullable = true)
    private String maPhieuDK;

    @Column(name = "\"maSo\"", nullable = true)
    private String maSo;

    @Column(name = "\"idBacSi\"", nullable = true)
    private UUID idBacSi;

    @Column(name = "\"maTram\"", nullable = true)
    private String maTram;

    @Column(name = "\"maGoi\"", nullable = true)
    private String maGoi;

}
