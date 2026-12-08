package com.famora.user;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.auth.AuthService;
import com.famora.auth.RefreshTokenService;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.family.FamilyAccessService;
import com.famora.notification.realtime.AdminSyncNotifier;
import com.famora.notification.realtime.RealtimeSyncRequested;

@Service
public class UserService {

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final RefreshTokenService refreshTokens;
    private final FamilyAccessService access;
    private final ApplicationEventPublisher publisher;
    private final UserPhotoService photos;
    private final JdbcTemplate jdbc;
    private final AdminSyncNotifier adminSync;

    public UserService(UserRepository users, PasswordEncoder passwords, RefreshTokenService refreshTokens,
            FamilyAccessService access, ApplicationEventPublisher publisher, UserPhotoService photos,
            JdbcTemplate jdbc, AdminSyncNotifier adminSync) {
        this.photos = photos;
        this.users = users;
        this.passwords = passwords;
        this.refreshTokens = refreshTokens;
        this.access = access;
        this.publisher = publisher;
        this.jdbc = jdbc;
        this.adminSync = adminSync;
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
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException raced) {
            throw new BusinessException(ErrorCode.PHONE_TAKEN);
        }

        Set<Long> affectedUsers = new LinkedHashSet<>();
        affectedUsers.add(userId);
        for (Long familyId : access.activeFamilyIds(userId)) {
            affectedUsers.addAll(access.activeUserIds(familyId));
        }
        publisher.publishEvent(new RealtimeSyncRequested(affectedUsers, List.of("Me", "Members")));
        adminSync.notifyAdmins();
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

    /**
     * Permanently deletes/anonymises the caller's account. Owners of shared families with other active members
     * must transfer ownership (or dissolve the family) first so the family is never left without an owner.
     */
    @Transactional
    public void deleteAccount(long userId, String password) {
        User user = activeUser(userId);
        if (user.hasPassword()) {
            if (password == null || password.isBlank() || !passwords.matches(password, user.getPasswordHash())) {
                throw new BusinessException(ErrorCode.WRONG_PASSWORD);
            }
        }

        Integer blockingFamilies = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM family_members mine
                JOIN families f ON f.id = mine.family_id
                WHERE mine.user_id = ?
                  AND mine.status = 'ACTIVE'
                  AND mine.role = 'OWNER'
                  AND f.personal = false
                  AND f.deleted_at IS NULL
                  AND EXISTS (
                      SELECT 1 FROM family_members other
                      WHERE other.family_id = mine.family_id
                        AND other.status = 'ACTIVE'
                        AND other.user_id <> ?
                  )""", Integer.class, userId, userId);
        if (blockingFamilies != null && blockingFamilies > 0) {
            throw new BusinessException(ErrorCode.OWNER_MUST_TRANSFER);
        }

        Set<Long> affectedUsers = new LinkedHashSet<>();
        for (Long familyId : access.activeFamilyIds(userId)) {
            affectedUsers.addAll(access.activeUserIds(familyId));
        }
        affectedUsers.remove(userId);

        jdbc.update("""
                UPDATE family_persons SET member_id = NULL
                WHERE member_id IN (SELECT id FROM family_members WHERE user_id = ?)""", userId);
        jdbc.update("""
                UPDATE families SET deleted_at = now()
                WHERE deleted_at IS NULL
                  AND id IN (
                      SELECT family_id FROM family_members
                      WHERE user_id = ? AND status = 'ACTIVE' AND role = 'OWNER'
                  )""", userId);
        jdbc.update("UPDATE family_members SET status = 'REMOVED', left_at = now() WHERE status = 'ACTIVE' AND user_id = ?",
                userId);
        jdbc.update("UPDATE reminder_schedules SET status = 'CANCELLED' WHERE status = 'PENDING' AND user_id = ?",
                userId);
        jdbc.update("DELETE FROM user_identities WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM user_photos WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM password_reset_otps WHERE user_id = ?", userId);
        jdbc.update("DELETE FROM notifications WHERE user_id = ?", userId);

        refreshTokens.revokeAll(userId);
        user.markDeleted();
        users.saveAndFlush(user);

        if (!affectedUsers.isEmpty()) {
            publisher.publishEvent(new RealtimeSyncRequested(affectedUsers, List.of("Families", "Family", "Members")));
        }
        adminSync.notifyAdmins();
    }

    /** A token for a deleted or locked account is treated as no longer valid. */
    private User activeUser(long userId) {
        return users.findById(userId)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
    }
}
