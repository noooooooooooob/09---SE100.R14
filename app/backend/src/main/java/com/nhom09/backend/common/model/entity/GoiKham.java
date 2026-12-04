package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "\"GOIKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class GoiKham {
    @Id
    @Column(name = "\"maGoi\"", nullable = false)
    private String maGoi;

    @Column(name = "\"tenGoi\"", nullable = true)
    private String tenGoi;

    @Column(name = "\"doTuoiApDung\"", nullable = true)
    private String doTuoiApDung;

    @Column(name = "\"gioiTinhApDung\"", nullable = true)
    private String gioiTinhApDung;

    @Column(name = "\"nhomDoiTuongApDung\"", length = 500)
    private String nhomDoiTuongApDung;

    @Column(name = "\"chuKy\"", nullable = true)
    private Integer chuKy;

    @Column(name = "\"dinhMucChiTra\"", nullable = true)
    private BigDecimal dinhMucChiTra;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

}
