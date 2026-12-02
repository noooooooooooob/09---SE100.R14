package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"BAOCAOTHONGKE\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class BaoCaoThongKe {
    @Id
    @Column(name = "\"maBaoCao\"", nullable = false)
    private String maBaoCao;

    @Column(name = "\"loaiBaoCao\"", nullable = true)
    private String loaiBaoCao;

    @Column(name = "\"kyBaoCao\"", nullable = true)
    private String kyBaoCao;

    @Column(name = "\"ngayLap\"", nullable = true)
    private OffsetDateTime ngayLap;

    @Column(name = "\"idQuanLy\"", nullable = true)
    private UUID idQuanLy;

}
