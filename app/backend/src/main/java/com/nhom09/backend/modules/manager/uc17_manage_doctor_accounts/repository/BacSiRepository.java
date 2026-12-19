package com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.repository;

import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.DoctorAccountResponse;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BacSiRepository extends JpaRepository<BacSi, UUID> {

    interface ShiftDoctor {
        UUID getId();
        String getName();
        String getCode();
        AccountStatus getStatus();
    }

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from BacSi b where b.idNguoiDung = :id")
    Optional<BacSi> lockById(UUID id);

    @Query("""
            select b.idNguoiDung as id, nd.hoTen as name, b.maBacSi as code, a.status as status
            from BacSi b join NguoiDung nd on nd.idNguoiDung = b.idNguoiDung
            join nd.taiKhoan a
            where b.maTram = :stationCode and a.role = com.nhom09.backend.common.identity.user.model.enums.Role.BAC_SI
            order by nd.hoTen, b.maBacSi
            """)
    List<ShiftDoctor> findShiftDoctors(String stationCode);

    boolean existsByMaBacSi(String maBacSi);

    boolean existsBySoChungChi(String soChungChi);

    /**
     * :pattern đã được service chuyển thành chữ thường, bọc %...% và escape bằng '!'.
     * Luôn truyền khác null để tránh lỗi suy luận kiểu tham số của PostgreSQL.
     * Khi :allStatus = true thì :status bị bỏ qua (truyền giá trị bất kỳ khác null).
     * LEFT JOIN TramYTe vì bác sĩ cũ có thể chưa có trạm (maTram = null).
     */
    @Query(value = """
            SELECT new com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.DoctorAccountResponse(
                a.id, a.identifier, nd.hoTen, nd.soDienThoai, nd.ngaySinh, nd.gioiTinh,
                b.maBacSi, b.soChungChi, b.chuyenKhoa, b.trangThaiHanhNghe,
                b.maTram, t.tenTram, a.status)
            FROM BacSi b
            JOIN NguoiDung nd ON nd.idNguoiDung = b.idNguoiDung
            JOIN nd.taiKhoan a
            LEFT JOIN TramYTe t ON t.maTram = b.maTram
            WHERE a.role = com.nhom09.backend.common.identity.user.model.enums.Role.BAC_SI
              AND (b.maTram IN :stations OR (:globalScope = true AND b.maTram IS NULL))
              AND (:allStatus = true OR a.status = :status)
              AND (   LOWER(nd.hoTen) LIKE :pattern ESCAPE '!'
                   OR LOWER(a.identifier) LIKE :pattern ESCAPE '!'
                   OR LOWER(b.maBacSi) LIKE :pattern ESCAPE '!'
                   OR LOWER(b.soChungChi) LIKE :pattern ESCAPE '!'
                   OR LOWER(t.tenTram) LIKE :pattern ESCAPE '!'
                   OR nd.soDienThoai LIKE :pattern ESCAPE '!')
            ORDER BY b.maBacSi ASC, nd.hoTen ASC, a.id ASC
            """,
            countQuery = """
            SELECT COUNT(b)
            FROM BacSi b
            JOIN NguoiDung nd ON nd.idNguoiDung = b.idNguoiDung
            JOIN nd.taiKhoan a
            LEFT JOIN TramYTe t ON t.maTram = b.maTram
            WHERE a.role = com.nhom09.backend.common.identity.user.model.enums.Role.BAC_SI
              AND (b.maTram IN :stations OR (:globalScope = true AND b.maTram IS NULL))
              AND (:allStatus = true OR a.status = :status)
              AND (   LOWER(nd.hoTen) LIKE :pattern ESCAPE '!'
                   OR LOWER(a.identifier) LIKE :pattern ESCAPE '!'
                   OR LOWER(b.maBacSi) LIKE :pattern ESCAPE '!'
                   OR LOWER(b.soChungChi) LIKE :pattern ESCAPE '!'
                   OR LOWER(t.tenTram) LIKE :pattern ESCAPE '!'
                   OR nd.soDienThoai LIKE :pattern ESCAPE '!')
            """)
    Page<DoctorAccountResponse> search(
            @Param("stations") List<String> stations,
            @Param("globalScope") boolean globalScope,
            @Param("pattern") String pattern,
            @Param("allStatus") boolean allStatus,
            @Param("status") AccountStatus status,
            Pageable pageable
    );

    @Query("""
            SELECT new com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto.DoctorAccountResponse(
                a.id, a.identifier, nd.hoTen, nd.soDienThoai, nd.ngaySinh, nd.gioiTinh,
                b.maBacSi, b.soChungChi, b.chuyenKhoa, b.trangThaiHanhNghe,
                b.maTram, t.tenTram, a.status)
            FROM BacSi b
            JOIN NguoiDung nd ON nd.idNguoiDung = b.idNguoiDung
            JOIN nd.taiKhoan a
            LEFT JOIN TramYTe t ON t.maTram = b.maTram
            WHERE a.id = :accountId
            """)
    Optional<DoctorAccountResponse> findDetailByAccountId(@Param("accountId") UUID accountId);
}
