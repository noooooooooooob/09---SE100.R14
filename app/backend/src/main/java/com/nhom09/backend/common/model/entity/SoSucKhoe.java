package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.OffsetDateTime;

@Entity
@Table(name = "\"SOSUCKHOE\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class SoSucKhoe {
    @Id
    @Column(name = "\"maSo\"", nullable = false)
    private String maSo;

    @Column(name = "\"ngayKhoiTao\"", nullable = true)
    private OffsetDateTime ngayKhoiTao;

    @Column(name = "\"nhomMau\"", nullable = true)
    private String nhomMau;

    @Column(name = "\"ngayCapNhat\"", nullable = true)
    private OffsetDateTime ngayCapNhat;

    @Column(name = "\"idNguoiDan\"", nullable = true)
    private UUID idNguoiDan;

}
