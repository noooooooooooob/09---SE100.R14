package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "\"TRAMYTE\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class TramYTe {
    @Id
    @Column(name = "\"maTram\"", nullable = false)
    private String maTram;

    @Column(name = "\"tenTram\"", nullable = true)
    private String tenTram;

    @Column(name = "\"diaChi\"", nullable = true)
    private String diaChi;

    @Column(name = "\"khuVuc\"", nullable = true)
    private String khuVuc;

}
