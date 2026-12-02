package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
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

}
