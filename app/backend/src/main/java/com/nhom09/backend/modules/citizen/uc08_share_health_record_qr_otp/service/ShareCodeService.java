package com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.service;

import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.MaChiaSe;
import com.nhom09.backend.common.model.entity.SoSucKhoe;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.dto.response.HealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc07_view_electronic_health_record.service.HealthRecordService;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.ShareCodeHistoryItemResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.ShareCodeResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.dto.response.SharedHealthRecordResponse;
import com.nhom09.backend.modules.citizen.uc08_share_health_record_qr_otp.repository.ShareCodeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ShareCodeService {
    public static final String ACTIVE = "HIEU_LUC";
    public static final String USED = "DA_SU_DUNG";
    public static final String REVOKED = "DA_THU_HOI";
    public static final String EXPIRED = "HET_HAN";

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration RATE_LIMIT_WINDOW = Duration.ofMinutes(1);

    private final ShareCodeRepository shareCodes;
    private final SoSucKhoeRepository healthRecords;
    private final HealthRecordService healthRecordService;
    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentHashMap<UUID, Deque<Instant>> failedLookupAttempts = new ConcurrentHashMap<>();

    public ShareCodeService(
            ShareCodeRepository shareCodes,
            SoSucKhoeRepository healthRecords,
            HealthRecordService healthRecordService
    ) {
        this.shareCodes = shareCodes;
        this.healthRecords = healthRecords;
        this.healthRecordService = healthRecordService;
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
    public List<ShareCodeHistoryItemResponse> getHistory(UUID citizenId) {
        String recordCode = getRecordCode(citizenId);
        OffsetDateTime now = OffsetDateTime.now();
        markExpired(recordCode, now);
        return shareCodes.findTop10ByMaSoOrderByThoiDiemTaoDesc(recordCode).stream()
                .map(this::historyItem)
                .toList();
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
        String token = generateUniqueToken();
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
                .forEach(old -> old.setTrangThai(REVOKED));
        return response(saved);
    }

    @Transactional
    public void revoke(UUID citizenId) {
        String recordCode = getRecordCode(citizenId);
        markExpired(recordCode, OffsetDateTime.now());
        shareCodes.findByMaSoAndTrangThai(recordCode, ACTIVE).forEach(code -> code.setTrangThai(REVOKED));
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public SharedHealthRecordResponse consumeByDoctor(UUID doctorUserId, String rawCode) {
        enforceRateLimit(doctorUserId);
        String normalized = normalizeCode(rawCode);
        if (normalized.isEmpty()) {
            recordFailure(doctorUserId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập hoặc quét mã chia sẻ hợp lệ.");
        }

        MaChiaSe shareCode = shareCodes.findByMaToken(normalized).orElse(null);
        if (shareCode == null) {
            recordFailure(doctorUserId);
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mã chia sẻ không tồn tại hoặc không hợp lệ.");
        }

        OffsetDateTime now = OffsetDateTime.now();
        if (ACTIVE.equals(shareCode.getTrangThai())
                && shareCode.getThoiDiemHetHan() != null
                && !shareCode.getThoiDiemHetHan().isAfter(now)) {
            shareCode.setTrangThai(EXPIRED);
            shareCodes.saveAndFlush(shareCode);
            recordFailure(doctorUserId);
            throw new ResponseStatusException(HttpStatus.GONE, "Mã chia sẻ đã hết hạn.");
        }

        if (!ACTIVE.equals(shareCode.getTrangThai())) {
            recordFailure(doctorUserId);
            String message = switch (shareCode.getTrangThai() == null ? "" : shareCode.getTrangThai()) {
                case USED -> "Mã chia sẻ này đã được sử dụng (mỗi mã chỉ dùng một lần).";
                case REVOKED -> "Mã chia sẻ đã bị người dân thu hồi.";
                case EXPIRED -> "Mã chia sẻ đã hết hạn.";
                default -> "Mã chia sẻ không còn hiệu lực.";
            };
            throw new ResponseStatusException(HttpStatus.GONE, message);
        }

        SoSucKhoe healthRecord = healthRecords.findById(shareCode.getMaSo())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy Sổ sức khỏe tương ứng."));

        // One-time use: mark code as consumed before returning the record.
        shareCode.setTrangThai(USED);
        shareCodes.saveAndFlush(shareCode);
        clearFailures(doctorUserId);

        HealthRecordResponse record = healthRecordService.getMyRecord(healthRecord.getIdNguoiDan());
        return new SharedHealthRecordResponse(
                shareCode.getLoaiMa(),
                shareCode.getThoiDiemTao(),
                shareCode.getThoiDiemHetHan(),
                now,
                record
        );
    }

    private void markExpired(String recordCode, OffsetDateTime now) {
        shareCodes.findByMaSoAndTrangThaiAndThoiDiemHetHanLessThanEqual(recordCode, ACTIVE, now)
                .forEach(code -> code.setTrangThai(EXPIRED));
    }

    private String getRecordCode(UUID citizenId) {
        if (citizenId == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa liên kết Sổ sức khỏe.");
        return healthRecords.findByIdNguoiDan(citizenId).map(SoSucKhoe::getMaSo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Tài khoản chưa có Sổ sức khỏe để chia sẻ."));
    }

    private String generateUniqueToken() {
        for (int attempt = 0; attempt < 16; attempt++) {
            // Six digits keep OTPs easy to read and QR payloads compact to scan.
            String token = String.format("%06d", secureRandom.nextInt(1_000_000));
            if (!shareCodes.existsByMaToken(token)) return token;
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Không thể cấp mã chia sẻ lúc này. Vui lòng thử lại.");
    }

    private String normalizeCode(String rawCode) {
        if (rawCode == null) return "";
        return rawCode.replaceAll("\\s+", "").trim();
    }

    private void enforceRateLimit(UUID actorId) {
        if (actorId == null) return;
        Instant cutoff = Instant.now().minus(RATE_LIMIT_WINDOW);
        Deque<Instant> attempts = failedLookupAttempts.get(actorId);
        if (attempts == null) return;
        synchronized (attempts) {
            while (!attempts.isEmpty() && attempts.peekFirst().isBefore(cutoff)) {
                attempts.pollFirst();
            }
            if (attempts.size() >= MAX_FAILED_ATTEMPTS) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Bạn đã nhập sai mã quá nhiều lần. Vui lòng thử lại sau 1 phút."
                );
            }
        }
    }

    private void recordFailure(UUID actorId) {
        if (actorId == null) return;
        Instant now = Instant.now();
        Instant cutoff = now.minus(RATE_LIMIT_WINDOW);
        Deque<Instant> attempts = failedLookupAttempts.computeIfAbsent(actorId, ignored -> new ArrayDeque<>());
        synchronized (attempts) {
            while (!attempts.isEmpty() && attempts.peekFirst().isBefore(cutoff)) {
                attempts.pollFirst();
            }
            attempts.addLast(now);
        }
    }

    private void clearFailures(UUID actorId) {
        if (actorId != null) {
            failedLookupAttempts.remove(actorId);
        }
    }

    private ShareCodeResponse response(MaChiaSe shareCode) {
        long remaining = Math.max(0, Duration.between(OffsetDateTime.now(), shareCode.getThoiDiemHetHan()).getSeconds());
        return new ShareCodeResponse(shareCode.getLoaiMa(), shareCode.getMaToken(), shareCode.getThoiDiemTao(), shareCode.getThoiDiemHetHan(), remaining);
    }

    private ShareCodeHistoryItemResponse historyItem(MaChiaSe shareCode) {
        String token = shareCode.getMaToken();
        String displayCode;
        if (ACTIVE.equals(shareCode.getTrangThai())) {
            displayCode = token;
        } else if (token != null && token.length() >= 3) {
            displayCode = "•••" + token.substring(token.length() - 3);
        } else {
            displayCode = "••••••";
        }
        return new ShareCodeHistoryItemResponse(
                shareCode.getIdMaChiaSe(),
                shareCode.getLoaiMa(),
                displayCode,
                shareCode.getThoiDiemTao(),
                shareCode.getThoiDiemHetHan(),
                shareCode.getTrangThai()
        );
    }
}
