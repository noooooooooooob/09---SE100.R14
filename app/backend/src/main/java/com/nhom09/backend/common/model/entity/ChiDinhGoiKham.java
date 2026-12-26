package com.nhom09.backend.common.model.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "\"CHIDINHGOIKHAM\"", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class ChiDinhGoiKham {
    @Id
    @Column(name = "\"maChiDinh\"", nullable = false)
    private String maChiDinh;

    @Column(name = "\"tenChiDinh\"", nullable = true)
    private String tenChiDinh;

    @Column(name = "\"donGia\"", nullable = true)
    private BigDecimal donGia;

    @Column(name = "\"batBuoc\"", nullable = true)
    private Boolean batBuoc;

    @Column(name = "\"maGoi\"", nullable = true)
    private String maGoi;

    @Column(name = "\"dangApDung\"", nullable = false)
    private boolean dangApDung = true;

}
