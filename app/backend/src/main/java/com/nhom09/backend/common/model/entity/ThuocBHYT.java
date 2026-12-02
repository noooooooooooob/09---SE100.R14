package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "\"THUOCBHYT\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class ThuocBHYT {
    @Id
    @Column(name = "\"maThuoc\"", nullable = false)
    private String maThuoc;

    @Column(name = "\"tenThuoc\"", nullable = true)
    private String tenThuoc;

    @Column(name = "\"donViTinh\"", nullable = true)
    private String donViTinh;

    @Column(name = "\"duocPhepKe\"", nullable = true)
    private Boolean duocPhepKe;

}
