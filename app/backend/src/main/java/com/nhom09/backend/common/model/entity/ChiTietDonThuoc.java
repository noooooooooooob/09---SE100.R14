package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "\"CHITIETDONTHUOC\"", schema = "public")
@IdClass(ChiTietDonThuocId.class)
@Getter
@Setter
@NoArgsConstructor
public class ChiTietDonThuoc {
    @Id
    @Column(name = "\"maDonThuoc\"", nullable = false)
    private String maDonThuoc;

    @Id
    @Column(name = "\"maThuoc\"", nullable = false)
    private String maThuoc;

    @Column(name = "\"soLuong\"", nullable = true)
    private Integer soLuong;

    @Column(name = "\"lieuDung\"", nullable = true)
    private String lieuDung;

    @Column(name = "\"cachDung\"", nullable = true)
    private String cachDung;

    @Column(name = "\"soNgay\"", nullable = true)
    private Integer soNgay;

}
