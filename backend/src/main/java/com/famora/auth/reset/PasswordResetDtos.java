package com.famora.auth.reset;

import com.famora.auth.reset.PasswordResetOtp.Channel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class PasswordResetDtos {

    private PasswordResetDtos() {
    }

    public record ForgotPasswordRequest(
            @NotNull(message = "Chọn hình thức nhận mã (Email hoặc Số điện thoại)")
            Channel channel,

            @NotBlank(message = "Nhập email hoặc số điện thoại")
            @Size(max = 254, message = "Thông tin tối đa 254 ký tự")
            String destination) {
    }

    public record ForgotPasswordResponse(
            String message,
            String maskedDestination,
            int expiresInSeconds,
            String deliveryMode,
            String devOtp) {
    }

    public record VerifyResetOtpRequest(
            @NotNull(message = "Chọn hình thức nhận mã")
            Channel channel,

            @NotBlank(message = "Nhập email hoặc số điện thoại")
            String destination,

            @NotBlank(message = "Nhập mã xác thực 6 chữ số")
            @Pattern(regexp = "^\\d{6}$", message = "Mã xác thực gồm 6 chữ số")
            String otp) {
    }

    public record ResetPasswordRequest(
            @NotNull(message = "Chọn hình thức nhận mã")
            Channel channel,

            @NotBlank(message = "Nhập email hoặc số điện thoại")
            String destination,

            @NotBlank(message = "Nhập mã xác thực 6 chữ số")
            @Pattern(regexp = "^\\d{6}$", message = "Mã xác thực gồm 6 chữ số")
            String otp,

            @NotBlank(message = "Nhập mật khẩu mới")
            @Size(min = 8, max = 72, message = "Mật khẩu từ 8 đến 72 ký tự")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Mật khẩu cần có cả chữ và số")
            String newPassword) {
    }
}
