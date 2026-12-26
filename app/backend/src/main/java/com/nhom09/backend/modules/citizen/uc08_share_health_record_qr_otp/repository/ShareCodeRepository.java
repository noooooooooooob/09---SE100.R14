package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.repository;

import com.nhom09.backend.common.model.entity.MaChiaSe;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ShareCodeRepository extends JpaRepository<MaChiaSe, UUID> {
    List<MaChiaSe> findByMaSoAndTrangThai(String maSo, String status);
    List<MaChiaSe> findByMaSoAndTrangThaiAndThoiDiemHetHanLessThanEqual(
            String maSo, String status, OffsetDateTime now);
    Optional<MaChiaSe> findFirstByMaSoAndTrangThaiAndThoiDiemHetHanAfterOrderByThoiDiemTaoDesc(
            String maSo, String status, OffsetDateTime now);
    Optional<MaChiaSe> findByMaToken(String maToken);
    List<MaChiaSe> findTop10ByMaSoOrderByThoiDiemTaoDesc(String maSo);
    boolean existsByMaToken(String token);
    boolean existsByMaTokenAndThoiDiemHetHanAfter(String token, OffsetDateTime now);
}
