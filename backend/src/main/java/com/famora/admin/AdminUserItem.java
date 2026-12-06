package com.famora.admin;

import java.time.Instant;

import com.famora.user.SystemRole;
import com.famora.user.UserStatus;

public record AdminUserItem(
        Long id,
        String fullName,
        String email,
        String phone,
        UserStatus status,
        SystemRole systemRole,
        Instant createdAt,
        long familyCount) {
}
