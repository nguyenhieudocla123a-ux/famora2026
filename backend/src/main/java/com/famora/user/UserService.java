package com.famora.user;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.auth.AuthService;
import com.famora.auth.RefreshTokenService;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.family.FamilyAccessService;
import com.famora.notification.realtime.RealtimeSyncRequested;

@Service
public class UserService {

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final RefreshTokenService refreshTokens;
    private final FamilyAccessService access;
    private final ApplicationEventPublisher publisher;
    private final UserPhotoService photos;

    public UserService(UserRepository users, PasswordEncoder passwords, RefreshTokenService refreshTokens,
            FamilyAccessService access, ApplicationEventPublisher publisher, UserPhotoService photos) {
        this.photos = photos;
        this.users = users;
        this.passwords = passwords;
        this.refreshTokens = refreshTokens;
        this.access = access;
        this.publisher = publisher;
    }

    @Transactional(readOnly = true)
    public UserResponse me(long userId) {
        return UserResponse.from(activeUser(userId));
    }

    @Transactional
    public UserResponse updateProfile(long userId, UpdateProfileRequest req) {
        User user = activeUser(userId);
        if (req.phone() != null) {
            if (req.phone().isBlank()) {
                user.setPhone(null);
            } else {
                String normPhone = PhoneNormalizer.normalize(req.phone());
                if (users.existsByPhoneAndIdNot(normPhone, userId)) {
                    throw new BusinessException(ErrorCode.PHONE_TAKEN);
                }
                user.setPhone(normPhone);
            }
        }
        if (req.avatarUrl() != null && !req.avatarUrl().trim().startsWith(UserPhotoService.urlPrefix(userId) + "?")) {
            photos.forget(userId);
        }
        user.updateProfile(req.fullName().trim(), req.dateOfBirth(), req.avatarUrl());
        users.saveAndFlush(user);

        Set<Long> affectedUsers = new LinkedHashSet<>();
        affectedUsers.add(userId);
        for (Long familyId : access.activeFamilyIds(userId)) {
            affectedUsers.addAll(access.activeUserIds(familyId));
        }
        publisher.publishEvent(new RealtimeSyncRequested(affectedUsers, List.of("Me", "Members")));
        return UserResponse.from(user);
    }

    /** Needs the current password; afterwards every device must sign in again. */
    @Transactional
    public void changePassword(long userId, ChangePasswordRequest req) {
        User user = activeUser(userId);
        if (!user.hasPassword()) {
            throw new BusinessException(ErrorCode.PASSWORD_NOT_SET);
        }
        if (!passwords.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException(ErrorCode.WRONG_PASSWORD);
        }
        if (AuthService.tooLongForBcrypt(req.newPassword())) {
            throw new BusinessException(ErrorCode.PASSWORD_TOO_LONG);
        }
        user.changePasswordHash(passwords.encode(req.newPassword()));
        refreshTokens.revokeAll(userId);
    }

    /** A token for a deleted or locked account is treated as no longer valid. */
    private User activeUser(long userId) {
        return users.findById(userId)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
    }
}
