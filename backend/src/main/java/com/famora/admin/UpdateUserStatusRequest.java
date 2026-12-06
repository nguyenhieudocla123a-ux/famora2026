package com.famora.admin;

import com.famora.user.UserStatus;

import jakarta.validation.constraints.NotNull;

public record UpdateUserStatusRequest(@NotNull(message = "Vui lòng chọn trạng thái") UserStatus status) {
}
