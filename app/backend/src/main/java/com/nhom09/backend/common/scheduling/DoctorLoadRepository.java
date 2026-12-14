package com.nhom09.backend.common.scheduling;

import com.nhom09.backend.common.model.entity.CaKham;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Truy vấn tải khám theo bác sĩ / ngày (khác CaKhamRepository của phần đặt lịch). */
public interface DoctorLoadRepository extends JpaRepository<CaKham, UUID> {

    List<CaKham> findByNgayKhamOrderByGioBatDauAsc(LocalDate ngayKham);

    boolean existsByIdBacSiAndNgayKham(UUID idBacSi, LocalDate ngayKham);

    /** Tổng số lượt đã đặt của bác sĩ trong ngày (cộng mọi ca). */
    @Query("SELECT COALESCE(SUM(c.soLuotDaDat), 0) FROM CaKham c WHERE c.idBacSi = :doctorId AND c.ngayKham = :date")
    long sumBooked(@Param("doctorId") UUID doctorId, @Param("date") LocalDate date);

    /** Mỗi dòng: [idNguoiDung (UUID), hoTen (String), maBacSi (String)]. */
    @Query("""
            SELECT b.idNguoiDung, nd.hoTen, b.maBacSi
            FROM BacSi b
            JOIN NguoiDung nd ON nd.idNguoiDung = b.idNguoiDung
            WHERE b.idNguoiDung IN :ids
            """)
    List<Object[]> findDoctorNames(@Param("ids") Collection<UUID> ids);
}
