package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Entity
@Table(name = "\"NGUOIDAN\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class NguoiDan {
    @Id
    @Column(name = "\"idNguoiDung\"", nullable = false)
    private UUID idNguoiDung;

    @Column(name = "\"cccd\"", nullable = false)
    private String cccd;

    @Column(name = "\"diaChiThuongTru\"", nullable = true)
    private String diaChiThuongTru;

    @Column(name = "\"diaChiTamTru\"", nullable = true)
    private String diaChiTamTru;

    @Column(name = "\"nhomDoiTuong\"", nullable = true)
    private String nhomDoiTuong;

}
