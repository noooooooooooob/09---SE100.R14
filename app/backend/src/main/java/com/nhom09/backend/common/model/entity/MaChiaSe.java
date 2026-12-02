package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"MACHIASHARE\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class MaChiaSe {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idMaChiaSe\"", nullable = false)
    private UUID idMaChiaSe;

    @Column(name = "\"loaiMa\"", nullable = true)
    private String loaiMa;

    @Column(name = "\"maToken\"", nullable = true)
    private String maToken;

    @Column(name = "\"thoiDiemTao\"", nullable = true)
    private OffsetDateTime thoiDiemTao;

    @Column(name = "\"thoiDiemHetHan\"", nullable = true)
    private OffsetDateTime thoiDiemHetHan;

    @Column(name = "\"trangThai\"", nullable = true)
    private String trangThai;

    @Column(name = "\"maSo\"", nullable = true)
    private String maSo;

}
