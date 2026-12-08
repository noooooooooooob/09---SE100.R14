package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

/** Định mức khám tối đa của một bác sĩ trong một ngày (ghi đè mức mặc định 50). */
@Entity
@Table(name = "\"DINHMUCBACSI\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class DinhMucBacSi {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "\"idDinhMuc\"", nullable = false)
    private UUID idDinhMuc;

    @Column(name = "\"idBacSi\"", nullable = false)
    private UUID idBacSi;

    @Column(name = "\"ngayKham\"", nullable = false)
    private LocalDate ngayKham;

    @Column(name = "\"soLuotToiDa\"", nullable = false)
    private Integer soLuotToiDa;

    @Column(name = "\"ngayCapNhat\"", nullable = false)
    private OffsetDateTime ngayCapNhat;

    @Column(name = "\"idQuanLy\"", nullable = true)
    private UUID idQuanLy;
}
