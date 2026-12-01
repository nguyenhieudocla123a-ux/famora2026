package com.famora.user;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Nhập họ tên")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @Past(message = "Ngày sinh phải ở trong quá khứ")
        LocalDate dateOfBirth,

        @Size(max = 500, message = "Đường dẫn ảnh tối đa 500 ký tự")
        String avatarUrl,

        @Size(max = 25, message = "Số điện thoại tối đa 25 ký tự")
        String phone) {

    public UpdateProfileRequest(String fullName, LocalDate dateOfBirth) {
        this(fullName, dateOfBirth, null, null);
    }

    public UpdateProfileRequest(String fullName, LocalDate dateOfBirth, String avatarUrl) {
        this(fullName, dateOfBirth, avatarUrl, null);
    }
}
