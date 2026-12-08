package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "\"CHITIEUKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class ChiTieuKham {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"maChiTieu\"", nullable = false)
    private UUID maChiTieu;

    /** "Đợt khám" trên màn thiết lập chỉ tiêu (VD: Quý 4/2026). */
    @Column(name = "\"kyApDung\"", nullable = true)
    private String kyApDung;

    @Column(name = "\"khuVuc\"", nullable = true)
    private String khuVuc;

    @Column(name = "\"soLuongToiDa\"", nullable = true)
    private Integer soLuongToiDa;

    @Column(name = "\"soLuongDaDat\"", nullable = true)
    private Integer soLuongDaDat;

    @Column(name = "\"maTram\"", nullable = true)
    private String maTram;

    /** Từ ngày (bao gồm). null = không giới hạn đầu. */
    @Column(name = "\"ngayBatDau\"", nullable = true)
    private LocalDate ngayBatDau;

    /** Đến ngày (bao gồm). null = không giới hạn cuối. */
    @Column(name = "\"ngayKetThuc\"", nullable = true)
    private LocalDate ngayKetThuc;

}
