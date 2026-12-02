package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "\"THAMSO\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class ThamSo {
    @Id
    @Column(name = "\"maThamSo\"", nullable = false)
    private String maThamSo;

    @Column(name = "\"tenThamSo\"", nullable = true)
    private String tenThamSo;

    @Column(name = "\"kieuDuLieu\"", nullable = true)
    private String kieuDuLieu;

    @Column(name = "\"giaTri\"", nullable = true)
    private String giaTri;

    @Column(name = "\"tinhTrang\"", nullable = true)
    private Boolean tinhTrang;

}
