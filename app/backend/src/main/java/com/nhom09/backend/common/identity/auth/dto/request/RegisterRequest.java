package com.nhom09.backend.common.identity.auth.dto.request;

import com.nhom09.backend.common.model.enums.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record RegisterRequest(
        @NotBlank(message = "CCCD không được để trống")
        @Pattern(regexp = "^\\d{12}$", message = "CCCD phải gồm đúng 12 chữ số")
        String cccd,

        @NotBlank(message = "Họ và tên không được để trống")
        @Size(max = 120, message = "Họ và tên tối đa 120 ký tự")
        String fullName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^(0\\d{9,10}|\\+84\\d{9,10})$", message = "Số điện thoại không hợp lệ")
        String phoneNumber,

        @PastOrPresent(message = "Ngày sinh không được ở tương lai")
        LocalDate ngaySinh,

        Gender gioiTinh,

        @NotBlank(message = "Địa chỉ thường trú không được để trống")
        @Size(max = 300, message = "Địa chỉ thường trú tối đa 300 ký tự")
        String diaChiThuongTru,

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 8, max = 64, message = "Mật khẩu phải từ 8 đến 64 ký tự")
        String password
) {
}
