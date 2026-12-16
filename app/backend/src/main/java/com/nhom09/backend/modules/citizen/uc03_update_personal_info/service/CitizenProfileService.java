package com.nhom09.backend.modules.citizen.uc03_update_personal_info.service;
import com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.request.UpdateCitizenProfileRequest;
import com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.response.CitizenProfileResponse;

import com.nhom09.backend.common.identity.security.userdetails.AccountUserDetailsService;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDanRepository;
import com.nhom09.backend.common.identity.user.repository.NguoiDungRepository;
import com.nhom09.backend.common.identity.user.repository.SoSucKhoeRepository;
import com.nhom09.backend.common.model.entity.NguoiDan;
import com.nhom09.backend.common.model.entity.NguoiDung;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class CitizenProfileService {
    private final NguoiDungRepository users;
    private final NguoiDanRepository citizens;
    private final SoSucKhoeRepository healthRecords;
    private final AccountRepository accounts;

    public CitizenProfileService(
            NguoiDungRepository users,
            NguoiDanRepository citizens,
            SoSucKhoeRepository healthRecords,
            AccountRepository accounts
    ) {
        this.users = users;
        this.citizens = citizens;
        this.healthRecords = healthRecords;
        this.accounts = accounts;
    }

    @Transactional(readOnly = true)
    public CitizenProfileResponse getProfile(UUID userId) {
        return response(user(userId), citizen(userId), userId);
    }

    @Transactional
    public CitizenProfileResponse updateProfile(
            UUID userId,
            UUID accountId,
            UpdateCitizenProfileRequest request
    ) {
        NguoiDung user = user(userId);
        NguoiDan citizen = citizen(userId);
        String phone = AccountUserDetailsService.toLocalPhone(request.phoneNumber().trim());
        String previousPhone = user.getSoDienThoai() == null
                ? null
                : AccountUserDetailsService.toLocalPhone(user.getSoDienThoai());

        if (!phone.equals(previousPhone)) {
            ensurePhoneAvailable(phone, userId, accountId);
        }

        // UC03 chỉ cho sửa thông tin liên hệ; họ tên, CCCD và mã Sổ sức khỏe luôn do hệ thống quản lý.
        user.setSoDienThoai(phone);
        citizen.setDiaChiThuongTru(request.permanentAddress().trim());
        String temporaryAddress = request.temporaryAddress() == null
                ? null
                : request.temporaryAddress().trim();
        citizen.setDiaChiTamTru(temporaryAddress == null || temporaryAddress.isEmpty()
                ? null
                : temporaryAddress);
        users.save(user);
        citizens.save(citizen);
        return response(user, citizen, userId);
    }

    private void ensurePhoneAvailable(String phone, UUID userId, UUID accountId) {
        String internationalPhone = AccountUserDetailsService.toIntlPhone(phone);
        boolean usedByAnotherCitizen = users.existsBySoDienThoaiAndIdNguoiDungNot(phone, userId)
                || users.existsBySoDienThoaiAndIdNguoiDungNot(internationalPhone, userId);
        boolean usedAsAnotherLogin = accounts.findByIdentifier(phone)
                .filter(account -> !account.getId().equals(accountId)).isPresent()
                || accounts.findByIdentifier(internationalPhone)
                .filter(account -> !account.getId().equals(accountId)).isPresent();

        if (usedByAnotherCitizen || usedAsAnotherLogin) {
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng");
        }
    }

    private NguoiDung user(UUID userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ người dân");
        }
        return users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ người dân"));
    }

    private NguoiDan citizen(UUID userId) {
        return citizens.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ người dân"));
    }

    private CitizenProfileResponse response(NguoiDung user, NguoiDan citizen, UUID userId) {
        String healthRecordCode = healthRecords.findByIdNguoiDan(userId)
                .map(record -> record.getMaSo())
                .orElse(null);
        return new CitizenProfileResponse(
                user.getHoTen(),
                user.getNgaySinh(),
                user.getGioiTinh(),
                mask(citizen.getCccd(), 4, 2),
                user.getSoDienThoai(),
                maskHealthRecordCode(healthRecordCode),
                citizen.getDiaChiThuongTru(),
                citizen.getDiaChiTamTru()
        );
    }

    private String mask(String value, int visibleStart, int visibleEnd) {
        if (value == null || value.isBlank()) return null;
        if (value.length() <= visibleStart + visibleEnd) return "•".repeat(value.length());
        return value.substring(0, visibleStart) + " •••• ••" + value.substring(value.length() - visibleEnd);
    }

    private String maskHealthRecordCode(String value) {
        if (value == null || value.isBlank()) return null;
        int prefixEnd = value.lastIndexOf('-') + 1;
        String prefix = prefixEnd > 0 ? value.substring(0, prefixEnd) : "";
        String identifier = prefixEnd > 0 ? value.substring(prefixEnd) : value;
        int visibleDigits = Math.min(4, identifier.length());
        return prefix + "•".repeat(Math.max(4, identifier.length() - visibleDigits))
                + identifier.substring(identifier.length() - visibleDigits);
    }
}
