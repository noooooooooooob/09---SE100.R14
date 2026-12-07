package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Entity
@Table(name = "\"BACSI\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class BacSi {
    @Id
    @Column(name = "\"idNguoiDung\"", nullable = false)
    private UUID idNguoiDung;

    @Column(name = "\"maBacSi\"", nullable = true)
    private String maBacSi;

    @Column(name = "\"soChungChi\"", nullable = true)
    private String soChungChi;

    @Column(name = "\"chuyenKhoa\"", nullable = true)
    private String chuyenKhoa;

    @Column(name = "\"trangThaiHanhNghe\"", nullable = true)
    private String trangThaiHanhNghe;

    /** Khóa ngoại tới TRAMYTE."maTram" (trạm y tế bác sĩ công tác). */
    @Column(name = "\"maTram\"", nullable = true)
    private String maTram;
}
