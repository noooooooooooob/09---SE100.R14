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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShareCodeServiceTest {

    @Mock
    private ShareCodeRepository shareCodes;
    @Mock
    private SoSucKhoeRepository healthRecords;
    @Mock
    private HealthRecordService healthRecordService;

    private ShareCodeService service;

    @BeforeEach
    void setUp() {
        service = new ShareCodeService(shareCodes, healthRecords, healthRecordService);
    }

    @Test
    void createRevokesPreviousActiveCodeAndChecksFullTableUniqueness() {
        UUID citizenId = UUID.randomUUID();
        SoSucKhoe record = new SoSucKhoe();
        record.setMaSo("SSK-001");
        record.setIdNguoiDan(citizenId);

        MaChiaSe oldCode = new MaChiaSe();
        oldCode.setIdMaChiaSe(UUID.randomUUID());
        oldCode.setMaSo("SSK-001");
        oldCode.setMaToken("111111");
        oldCode.setTrangThai(ShareCodeService.ACTIVE);

        when(healthRecords.findByIdNguoiDan(citizenId)).thenReturn(Optional.of(record));
        when(shareCodes.findByMaSoAndTrangThaiAndThoiDiemHetHanLessThanEqual(anyString(), anyString(), any()))
                .thenReturn(List.of());
        when(shareCodes.existsByMaToken(anyString())).thenReturn(false);
        when(shareCodes.saveAndFlush(any(MaChiaSe.class))).thenAnswer(inv -> {
            MaChiaSe saved = inv.getArgument(0);
            saved.setIdMaChiaSe(UUID.randomUUID());
            return saved;
        });
        when(shareCodes.findByMaSoAndTrangThai("SSK-001", ShareCodeService.ACTIVE))
                .thenReturn(List.of(oldCode));

        ShareCodeResponse created = service.create(citizenId, "qr");

        assertThat(created.type()).isEqualTo("QR");
        assertThat(created.code()).matches("\\d{6}");
        assertThat(oldCode.getTrangThai()).isEqualTo(ShareCodeService.REVOKED);
        verify(shareCodes).existsByMaToken(created.code());
    }

    @Test
    void consumeByDoctorMarksCodeAsUsedAndRejectsSecondUse() {
        UUID doctorId = UUID.randomUUID();
        UUID citizenId = UUID.randomUUID();

        MaChiaSe shareCode = new MaChiaSe();
        shareCode.setIdMaChiaSe(UUID.randomUUID());
        shareCode.setLoaiMa("OTP");
        shareCode.setMaToken("974060");
        shareCode.setMaSo("SSK-001");
        shareCode.setThoiDiemTao(OffsetDateTime.now().minusMinutes(2));
        shareCode.setThoiDiemHetHan(OffsetDateTime.now().plusMinutes(28));
        shareCode.setTrangThai(ShareCodeService.ACTIVE);

        SoSucKhoe record = new SoSucKhoe();
        record.setMaSo("SSK-001");
        record.setIdNguoiDan(citizenId);

        HealthRecordResponse healthRecord = new HealthRecordResponse(
                "SSK-001", "O+", null, null,
                new HealthRecordResponse.Demographics("Luong Xuan Bao", null, "NAM", "••••••1234", "0900000001", "NGUOI_DAN"),
                List.of(), List.of(), List.of()
        );

        when(shareCodes.findByMaToken("974060")).thenReturn(Optional.of(shareCode));
        when(healthRecords.findById("SSK-001")).thenReturn(Optional.of(record));
        when(healthRecordService.getMyRecord(citizenId)).thenReturn(healthRecord);

        SharedHealthRecordResponse result = service.consumeByDoctor(doctorId, " 974 060 ");

        assertThat(result.shareType()).isEqualTo("OTP");
        assertThat(result.record().recordCode()).isEqualTo("SSK-001");
        assertThat(shareCode.getTrangThai()).isEqualTo(ShareCodeService.USED);

        assertThatThrownBy(() -> service.consumeByDoctor(doctorId, "974060"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.GONE));
    }

    @Test
    void consumeByDoctorMarksExpiredCodeAndRejects() {
        UUID doctorId = UUID.randomUUID();
        MaChiaSe expiredCode = new MaChiaSe();
        expiredCode.setIdMaChiaSe(UUID.randomUUID());
        expiredCode.setLoaiMa("QR");
        expiredCode.setMaToken("123456");
        expiredCode.setMaSo("SSK-001");
        expiredCode.setThoiDiemTao(OffsetDateTime.now().minusMinutes(45));
        expiredCode.setThoiDiemHetHan(OffsetDateTime.now().minusMinutes(15));
        expiredCode.setTrangThai(ShareCodeService.ACTIVE);

        when(shareCodes.findByMaToken("123456")).thenReturn(Optional.of(expiredCode));

        assertThatThrownBy(() -> service.consumeByDoctor(doctorId, "123456"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.GONE));

        assertThat(expiredCode.getTrangThai()).isEqualTo(ShareCodeService.EXPIRED);
        verify(shareCodes).saveAndFlush(expiredCode);
    }

    @Test
    void consumeByDoctorRateLimitsAfterFiveFailures() {
        UUID doctorId = UUID.randomUUID();
        when(shareCodes.findByMaToken(anyString())).thenReturn(Optional.empty());

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.consumeByDoctor(doctorId, "000000"))
                    .isInstanceOf(ResponseStatusException.class)
                    .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        }

        assertThatThrownBy(() -> service.consumeByDoctor(doctorId, "000000"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
    }

    @Test
    void getHistoryMasksInactiveCodesAndKeepsActiveVisible() {
        UUID citizenId = UUID.randomUUID();
        SoSucKhoe record = new SoSucKhoe();
        record.setMaSo("SSK-001");
        record.setIdNguoiDan(citizenId);

        MaChiaSe active = new MaChiaSe();
        active.setIdMaChiaSe(UUID.randomUUID());
        active.setLoaiMa("OTP");
        active.setMaToken("974060");
        active.setTrangThai(ShareCodeService.ACTIVE);

        MaChiaSe used = new MaChiaSe();
        used.setIdMaChiaSe(UUID.randomUUID());
        used.setLoaiMa("QR");
        used.setMaToken("654321");
        used.setTrangThai(ShareCodeService.USED);

        when(healthRecords.findByIdNguoiDan(citizenId)).thenReturn(Optional.of(record));
        when(shareCodes.findByMaSoAndTrangThaiAndThoiDiemHetHanLessThanEqual(anyString(), anyString(), any()))
                .thenReturn(List.of());
        when(shareCodes.findTop10ByMaSoOrderByThoiDiemTaoDesc("SSK-001")).thenReturn(List.of(active, used));

        List<ShareCodeHistoryItemResponse> history = service.getHistory(citizenId);

        assertThat(history).hasSize(2);
        assertThat(history.get(0).maskedCode()).isEqualTo("974060");
        assertThat(history.get(1).maskedCode()).isEqualTo("•••321");
        assertThat(history.get(1).status()).isEqualTo(ShareCodeService.USED);
    }
}
