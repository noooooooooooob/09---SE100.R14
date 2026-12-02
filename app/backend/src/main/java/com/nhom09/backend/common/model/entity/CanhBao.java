package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"CANHBAO\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class CanhBao {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idCanhBao\"", nullable = false)
    private UUID idCanhBao;

    @Column(name = "\"loaiCanhBao\"", nullable = true)
    private String loaiCanhBao;

    @Column(name = "\"thongDiep\"", nullable = true)
    private String thongDiep;

    @Column(name = "\"mucNguyCoGoiY\"", nullable = true)
    private Integer mucNguyCoGoiY;

    @Column(name = "\"ngayTao\"", nullable = true)
    private OffsetDateTime ngayTao;

    @Column(name = "\"maPhieuKham\"", nullable = true)
    private String maPhieuKham;

}
