package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.model.entity.BacSi;
import com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.repository.BacSiRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Objects;
import java.util.UUID;

@Component
public class DoctorContext {
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private final BacSiRepository doctors;

    public DoctorContext(BacSiRepository doctors) {
        this.doctors = doctors;
    }

    public BacSi requireDoctor(AccountPrincipal principal) {
        if (principal == null || principal.getRole() != Role.BAC_SI || principal.getNguoiDungId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản chưa liên kết bác sĩ.");
        }
        return doctors.findById(principal.getNguoiDungId())
                .filter(doctor -> doctor.getMaTram() != null && !doctor.getMaTram().isBlank())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Bác sĩ chưa được phân công trạm."));
    }

    public static boolean owns(BacSi doctor, UUID doctorId, String stationCode) {
        return Objects.equals(doctor.getIdNguoiDung(), doctorId) && Objects.equals(doctor.getMaTram(), stationCode);
    }

    public LocalDate today() {
        return LocalDate.now(BUSINESS_ZONE);
    }

    public OffsetDateTime now() {
        return OffsetDateTime.now(BUSINESS_ZONE);
    }

    static String maskIdentifier(String value) {
        return value == null || value.length() < 4 ? null : "••••••" + value.substring(value.length() - 4);
    }
}
