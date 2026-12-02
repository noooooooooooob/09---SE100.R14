package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;
import java.math.BigDecimal;

@Entity
@Table(name = "\"THEBHYT\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class TheBHYT {
    @Id
    @Column(name = "\"maTheBHYT\"", nullable = false)
    private String maTheBHYT;

    @Column(name = "\"ngayHetHan\"", nullable = true)
    private LocalDate ngayHetHan;

    @Column(name = "\"trangThaiDoiSoat\"", nullable = true)
    private String trangThaiDoiSoat;

    @Column(name = "\"mucHuong\"", nullable = true)
    private BigDecimal mucHuong;

    @Column(name = "\"idNguoiDan\"", nullable = true)
    private UUID idNguoiDan;

}
