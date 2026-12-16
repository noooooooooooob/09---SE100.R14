package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "\"HOSOCHUYENTUYEN\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class HoSoChuyenTuyen {
    @Id
    @Column(name = "\"maChuyenTuyen\"", nullable = false)
    private String maChuyenTuyen;

    @Column(name = "\"lyDo\"", nullable = true)
    private String lyDo;

    @Column(name = "\"tomTatBenhSu\"", nullable = true)
    private String tomTatBenhSu;

    @Column(name = "\"noiTiepNhan\"", length = 160)
    private String noiTiepNhan;

    @Column(name = "\"dienBienLamSang\"")
    private String dienBienLamSang;

    @Column(name = "\"ngayLap\"", nullable = true)
    private LocalDate ngayLap;

    @Column(name = "\"ngayHetHieuLuc\"", nullable = true)
    private LocalDate ngayHetHieuLuc;

    @Column(name = "\"trangThaiGui\"", nullable = true)
    private String trangThaiGui;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

}
