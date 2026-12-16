package com.nhom09.backend.modules.citizen.uc03_update_personal_info.dto.response;

import com.nhom09.backend.common.model.enums.Gender;

import java.time.LocalDate;

/** Dữ liệu hồ sơ cần hiển thị; định danh cá nhân được che trước khi trả về FE. */
public record CitizenProfileResponse(
        String fullName,
        LocalDate dateOfBirth,
        Gender gender,
        String maskedCccd,
        String phoneNumber,
        String maskedHealthRecordCode,
        String permanentAddress,
        String temporaryAddress
) {
}
