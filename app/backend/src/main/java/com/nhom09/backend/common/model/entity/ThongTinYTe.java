package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;

@Entity
@Table(name = "\"THONGTINYTE\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class ThongTinYTe {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idThongTin\"", nullable = false)
    private UUID idThongTin;

    @Column(name = "\"loaiThongTin\"", nullable = true)
    private String loaiThongTin;

    @Column(name = "\"noiDung\"", nullable = true)
    private String noiDung;

    @Column(name = "\"ngayGhiNhan\"", nullable = true)
    private LocalDate ngayGhiNhan;

    @Column(name = "\"maSo\"", nullable = true)
    private String maSo;

}
