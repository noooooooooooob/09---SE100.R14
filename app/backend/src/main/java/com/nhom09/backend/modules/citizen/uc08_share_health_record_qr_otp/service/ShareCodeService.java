package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.service;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.request.CreateShareCodeRequest;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.ShareCodeResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.repository.ShareCodeRepository;

import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.MaChiaSe;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ShareCodeService {
    private static final String ACTIVE = "HIEU_LUC";
    private final ShareCodeRepository shareCodes;
    private final SoSucKhoeRepository healthRecords;
    private final SecureRandom secureRandom = new SecureRandom();

    public ShareCodeService(ShareCodeRepository shareCodes, SoSucKhoeRepository healthRecords) {
        this.shareCodes = shareCodes;
        this.healthRecords = healthRecords;
    }

    @Transactional
    public ShareCodeResponse getActive(UUID citizenId) {
        String recordCode = getRecordCode(citizenId);
        OffsetDateTime now = OffsetDateTime.now();
        markExpired(recordCode, now);
        return shareCodes.findFirstByMaSoAndTrangThaiAndThoiDiemHetHanAfterOrderByThoiDiemTaoDesc(recordCode, ACTIVE, now)
                .map(this::response).orElse(null);
    }

    @Transactional
    public ShareCodeResponse create(UUID citizenId, String requestedType) {
        String recordCode = getRecordCode(citizenId);
        String type = requestedType.trim().toUpperCase();
        if (!List.of("QR", "OTP").contains(type)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Loại mã chỉ hỗ trợ QR hoặc OTP.");
        }
        OffsetDateTime now = OffsetDateTime.now();
        markExpired(recordCode, now);
        String token = generateUniqueToken(type, now);
        MaChiaSe next = new MaChiaSe();
        next.setLoaiMa(type);
        next.setMaToken(token);
        next.setThoiDiemTao(now);
        next.setThoiDiemHetHan(now.plusMinutes(30));
        next.setTrangThai(ACTIVE);
        next.setMaSo(recordCode);
        // Save first; only invalidate the old code after the replacement is safely persisted.
        MaChiaSe saved = shareCodes.saveAndFlush(next);
        shareCodes.findByMaSoAndTrangThai(recordCode, ACTIVE).stream()
                .filter(old -> !old.getIdMaChiaSe().equals(saved.getIdMaChiaSe()))
                .forEach(old -> old.setTrangThai("DA_THU_HOI"));
        return response(saved);
    }

    @Transactional
    public void revoke(UUID citizenId) {
        String recordCode = getRecordCode(citizenId);
        markExpired(recordCode, OffsetDateTime.now());
        shareCodes.findByMaSoAndTrangThai(recordCode, ACTIVE).forEach(code -> code.setTrangThai("DA_THU_HOI"));
    }

    private void markExpired(String recordCode, OffsetDateTime now) {
        shareCodes.findByMaSoAndTrangThaiAndThoiDiemHetHanLessThanEqual(recordCode, ACTIVE, now)
                .forEach(code -> code.setTrangThai("HET_HAN"));
    }

    private String getRecordCode(UUID citizenId) {
        if (citizenId == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa liên kết Sổ sức khỏe.");
        return healthRecords.findByIdNguoiDan(citizenId).map(record -> record.getMaSo())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa có Sổ sức khỏe để chia sẻ."));
    }

    private String generateUniqueToken(String type, OffsetDateTime now) {
        for (int attempt = 0; attempt < 8; attempt++) {
            // Six digits keep OTPs easy to read and QR payloads compact to scan.
            String token = String.format("%06d", secureRandom.nextInt(1_000_000));
            if (!shareCodes.existsByMaTokenAndThoiDiemHetHanAfter(token, now)) return token;
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Không thể cấp mã chia sẻ lúc này. Vui lòng thử lại.");
    }

    private ShareCodeResponse response(MaChiaSe shareCode) {
        long remaining = Math.max(0, Duration.between(OffsetDateTime.now(), shareCode.getThoiDiemHetHan()).getSeconds());
        return new ShareCodeResponse(shareCode.getLoaiMa(), shareCode.getMaToken(), shareCode.getThoiDiemTao(), shareCode.getThoiDiemHetHan(), remaining);
    }
}
