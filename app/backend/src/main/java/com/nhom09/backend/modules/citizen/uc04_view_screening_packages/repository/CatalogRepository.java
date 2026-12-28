package com.nhom09.backend.modules.citizen.uc04_view_screening_packages.repository;

import com.nhom09.backend.common.model.entity.GoiKham;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.UUID;

public interface CatalogRepository extends JpaRepository<GoiKham, String> {
    @Query("""
            select count(p) from PhieuDangKy p
            where p.idNguoiDan = :citizenId and p.maGoi = :packageCode
              and p.trangThai in ('DA_DAT', 'DA_TIEP_NHAN')
              and (:excludeBookingCode is null or p.maPhieuDK <> :excludeBookingCode)
            """)
    long countActiveBookings(@Param("citizenId") UUID citizenId,
                             @Param("packageCode") String packageCode,
                             @Param("excludeBookingCode") String excludeBookingCode);

    @Query(value = """
            select max((p."ngayKham" at time zone 'Asia/Ho_Chi_Minh')::date)
            from "PHIEUKHAM" p
            join "SOSUCKHOE" s on s."maSo" = p."maSo"
            where s."idNguoiDan" = :citizenId
              and p."maGoi" = :packageCode
              and p."trangThai" in ('HOAN_TAT', 'DA_KHAM', 'COMPLETED')
            """, nativeQuery = true)
    LocalDate findLatestCompletedExamDate(@Param("citizenId") UUID citizenId,
                                          @Param("packageCode") String packageCode);
}
