package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;
import java.time.LocalDate;

@Entity
@Table(name = "\"LICHSUTIEMCHUNG\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class LichSuTiemChung {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idTiemChung\"", nullable = false)
    private UUID idTiemChung;

    @Column(name = "\"tenVacXin\"", nullable = true)
    private String tenVacXin;

    @Column(name = "\"ngayTiem\"", nullable = true)
    private LocalDate ngayTiem;

    @Column(name = "\"soMui\"", nullable = true)
    private Integer soMui;

    @Column(name = "\"maSo\"", nullable = true)
    private String maSo;

}
