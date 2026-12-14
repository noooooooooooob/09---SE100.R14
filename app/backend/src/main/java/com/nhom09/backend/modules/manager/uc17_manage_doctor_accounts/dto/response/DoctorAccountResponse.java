package com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto;

import com.nhom09.backend.common.identity.user.model.enums.AccountStatus;
import com.nhom09.backend.common.model.enums.Gender;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Cũng được dùng làm constructor expression trong JPQL (BacSiRepository),
 * nên thứ tự và kiểu các tham số phải khớp với câu SELECT NEW.
 */
public record DoctorAccountResponse(
        UUID id,
        String identifier,
        String fullName,
        String phoneNumber,
        LocalDate ngaySinh,
        Gender gioiTinh,
        String maBacSi,
        String soChungChi,
        String chuyenKhoa,
        String trangThaiHanhNghe,
        String maTram,
        String tenTram,
        AccountStatus status
) {
}
