package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Entity
@Table(name = "\"QUANLY\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class QuanLy {
    @Id
    @Column(name = "\"idNguoiDung\"", nullable = false)
    private UUID idNguoiDung;

    @Column(name = "\"maQuanLy\"", nullable = true)
    private String maQuanLy;

    @Column(name = "\"donViCongTac\"", nullable = true)
    private String donViCongTac;

    @Column(name = "\"phamViQuanLy\"", nullable = true)
    private String phamViQuanLy;

}
