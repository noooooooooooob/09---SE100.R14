package com.nhom09.backend.modules.manager.uc17_manage_doctor_accounts.dto;

import com.nhom09.backend.common.model.enums.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CreateDoctorAccountRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 120, message = "Họ tên tối đa 120 ký tự")
        String fullName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^(\\+?84|0)\\d{9}$", message = "Số điện thoại không đúng định dạng")
        String phoneNumber,

        @NotNull(message = "Vui lòng nhập ngày sinh")
        @Past(message = "Ngày sinh phải ở quá khứ")
        LocalDate ngaySinh,

        @NotNull(message = "Vui lòng chọn giới tính") Gender gioiTinh,

        /** Tên đăng nhập. Để trống thì dùng số điện thoại. */
        @Size(max = 64, message = "Tên đăng nhập tối đa 64 ký tự")
        String identifier,

        @NotBlank(message = "Mã bác sĩ không được để trống")
        @Size(max = 50, message = "Mã bác sĩ tối đa 50 ký tự")
        String maBacSi,

        @NotBlank(message = "Số chứng chỉ hành nghề không được để trống")
        @Size(max = 50, message = "Số chứng chỉ tối đa 50 ký tự")
        String soChungChi,

        @NotBlank(message = "Chuyên khoa không được để trống")
        @Size(max = 100, message = "Chuyên khoa tối đa 100 ký tự")
        String chuyenKhoa,

        /** Mã trạm y tế (TRAMYTE.maTram) mà bác sĩ công tác. */
        @NotBlank(message = "Vui lòng chọn trạm y tế")
        String maTram,

        /** Mật khẩu khởi tạo do quản lý nhập, 8–72 byte (BCrypt). */
        @NotBlank(message = "Mật khẩu khởi tạo không được để trống")
        String password
) {
}
