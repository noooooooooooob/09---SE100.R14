package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "\"LICHTAIKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class LichTaiKham {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idTaiKham\"", nullable = false)
    private UUID idTaiKham;

    @Column(name = "\"ngayTaiKham\"", nullable = true)
    private LocalDate ngayTaiKham;

    @Column(name = "\"gioTaiKham\"")
    private LocalTime gioTaiKham;

    @Column(name = "\"loiDan\"", nullable = true)
    private String loiDan;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

}
