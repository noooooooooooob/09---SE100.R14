package com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.repository;

import com.nhom09.backend.common.model.entity.ChiTieuKham;
import com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto.ExamQuotaResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Repository riêng cho màn thiết lập chỉ tiêu (khác ChiTieuKhamRepository của phần đặt lịch). */
public interface ExamQuotaRepository extends JpaRepository<ChiTieuKham, UUID> {

    @Query("""
            SELECT new com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto.ExamQuotaResponse(
                c.maChiTieu, c.kyApDung, c.maTram, t.tenTram,
                c.soLuongToiDa, c.soLuongDaDat, c.ngayBatDau, c.ngayKetThuc, c.khuVuc,
                (select count(p) from PhieuDangKy p where p.maChiTieu=c.maChiTieu and p.trangThai <> 'DA_HUY'))
            FROM ChiTieuKham c
            LEFT JOIN TramYTe t ON t.maTram = c.maTram
            ORDER BY t.tenTram ASC, c.ngayBatDau ASC
            """)
    List<ExamQuotaResponse> findAllDetails();

    @Query("""
            SELECT new com.nhom09.backend.modules.manager.uc19_manage_exam_quotas.dto.ExamQuotaResponse(
                c.maChiTieu, c.kyApDung, c.maTram, t.tenTram,
                c.soLuongToiDa, c.soLuongDaDat, c.ngayBatDau, c.ngayKetThuc, c.khuVuc,
                (select count(p) from PhieuDangKy p where p.maChiTieu=c.maChiTieu and p.trangThai <> 'DA_HUY'))
            FROM ChiTieuKham c
            LEFT JOIN TramYTe t ON t.maTram = c.maTram
            WHERE c.maChiTieu = :id
            """)
    Optional<ExamQuotaResponse> findDetailById(@Param("id") UUID id);

    /**
     * Số chỉ tiêu khác của cùng trạm có khoảng ngày giao với [startDate, endDate].
     * Chỉ tiêu cũ không có ngày (null) coi như áp dụng mọi ngày nên cũng tính là giao.
     * Luôn truyền excludeId khác null (khi tạo mới truyền UUID rỗng) để tránh lỗi suy luận kiểu của PostgreSQL.
     */
    @Query("""
            SELECT COUNT(c) FROM ChiTieuKham c
            WHERE c.maTram = :maTram
              AND (:area = '' OR trim(coalesce(c.khuVuc,'')) = '' OR lower(trim(c.khuVuc)) = lower(:area)
                   OR c.khuVuc = :stationArea)
              AND c.maChiTieu <> :excludeId
              AND (c.ngayBatDau IS NULL OR c.ngayBatDau <= :endDate)
              AND (c.ngayKetThuc IS NULL OR c.ngayKetThuc >= :startDate)
            """)
    long countOverlapping(
            @Param("maTram") String maTram,
            @Param("area") String area, @Param("stationArea") String stationArea,
            @Param("excludeId") UUID excludeId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
