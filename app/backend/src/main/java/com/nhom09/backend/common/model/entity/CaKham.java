package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "\"CAKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class CaKham {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idCaKham\"", nullable = false)
    private UUID idCaKham;

    @Column(name = "\"ngayKham\"", nullable = true)
    private LocalDate ngayKham;

    @Column(name = "\"gioBatDau\"", nullable = true)
    private LocalTime gioBatDau;

    @Column(name = "\"gioKetThuc\"", nullable = true)
    private LocalTime gioKetThuc;

    @Column(name = "\"soLuotDaDat\"", nullable = true)
    private Integer soLuotDaDat;

    @Column(name = "\"maTram\"", nullable = true)
    private String maTram;

    @Column(name = "\"idBacSi\"", nullable = true)
    private UUID idBacSi;

}
