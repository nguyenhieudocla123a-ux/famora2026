package com.famora.admin;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.auth.RefreshTokenService;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.feedback.FeedbackCategory;
import com.famora.feedback.FeedbackStatus;
import com.famora.notification.realtime.AdminSyncNotifier;
import com.famora.notification.realtime.RealtimeSyncRequested;
import com.famora.user.SystemRole;
import com.famora.user.User;
import com.famora.user.UserRepository;
import com.famora.user.UserStatus;

/** System-level admin operations: metrics overview, feedback triage, and account lock/unlock. */
@Service
public class AdminService {

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final RefreshTokenService refreshTokens;
    private final AdminSyncNotifier adminSync;
    private final ApplicationEventPublisher publisher;

    public AdminService(JdbcTemplate jdbc, UserRepository users, RefreshTokenService refreshTokens,
            AdminSyncNotifier adminSync, ApplicationEventPublisher publisher) {
        this.jdbc = jdbc;
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.adminSync = adminSync;
        this.publisher = publisher;
    }

    private User requireAdmin(long callerId) {
        User caller = users.findById(callerId)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
        if (caller.getSystemRole() != SystemRole.ADMIN) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        return caller;
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse overview(long callerId) {
        requireAdmin(callerId);
        List<AdminOverviewResponse.DailyActivity> daily = jdbc.query("""
                SELECT d::date AS day,
                       (SELECT COUNT(*) FROM users u
                        WHERE u.status <> 'DELETED'
                          AND (u.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date) AS signups,
                       (SELECT COUNT(*) FROM user_feedback f
                        WHERE (f.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date) AS feedback,
                       (SELECT COUNT(*) FROM family_events e
                        WHERE e.deleted_at IS NULL
                          AND (e.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date) AS events
                FROM generate_series(
                         (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 6,
                         (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
                         interval '1 day') AS d
                ORDER BY d
                """, (rs, rowNum) -> new AdminOverviewResponse.DailyActivity(
                rs.getObject("day", java.time.LocalDate.class),
                rs.getLong("signups"),
                rs.getLong("feedback"),
                rs.getLong("events")));

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (FeedbackCategory c : FeedbackCategory.values()) {
            byCategory.put(c.name(), 0L);
        }
        jdbc.query("SELECT category, COUNT(*) AS n FROM user_feedback GROUP BY category",
                rs -> {
                    byCategory.put(rs.getString("category"), rs.getLong("n"));
                });

        return jdbc.queryForObject("""
                SELECT
                    (SELECT COUNT(*) FROM users WHERE status <> 'DELETED') AS total_users,
                    (SELECT COUNT(*) FROM users WHERE status = 'ACTIVE') AS active_users,
                    (SELECT COUNT(*) FROM users WHERE status = 'LOCKED') AS locked_users,
                    (SELECT COUNT(*) FROM families WHERE personal = false AND deleted_at IS NULL) AS total_families,
                    (SELECT COUNT(*) FROM family_events WHERE deleted_at IS NULL) AS total_events,
                    (SELECT COUNT(*) FROM user_feedback WHERE status = 'NEW') AS new_feedback_count,
                    (SELECT COUNT(*) FROM user_feedback WHERE status = 'IN_PROGRESS') AS in_progress_feedback_count,
                    (SELECT COUNT(*) FROM user_feedback WHERE status = 'RESOLVED') AS resolved_feedback_count,
                    (SELECT COUNT(*) FROM user_feedback WHERE status = 'DISMISSED') AS dismissed_feedback_count,
                    (SELECT COUNT(*) FROM user_feedback) AS total_feedback_count
                """, (rs, rowNum) -> new AdminOverviewResponse(
                rs.getLong("total_users"),
                rs.getLong("active_users"),
                rs.getLong("locked_users"),
                rs.getLong("total_families"),
                rs.getLong("total_events"),
                rs.getLong("new_feedback_count"),
                rs.getLong("in_progress_feedback_count"),
                rs.getLong("resolved_feedback_count"),
                rs.getLong("dismissed_feedback_count"),
                rs.getLong("total_feedback_count"),
                daily,
                byCategory));
    }

    @Transactional(readOnly = true)
    public List<AdminFeedbackItem> listFeedback(long callerId, FeedbackStatus statusFilter) {
        requireAdmin(callerId);
        String baseSql = """
                SELECT f.id, f.user_id, u.full_name, u.email, f.category, f.message,
                       f.app_version, f.platform, f.status, f.admin_note, f.handled_at, f.created_at
                FROM user_feedback f
                JOIN users u ON u.id = f.user_id
                """;
        String orderLimit = """
                ORDER BY CASE f.status
                             WHEN 'NEW' THEN 0
                             WHEN 'IN_PROGRESS' THEN 1
                             WHEN 'RESOLVED' THEN 2
                             ELSE 3
                         END,
                         f.created_at DESC
                LIMIT 100
                """;
        if (statusFilter != null) {
            return jdbc.query(baseSql + " WHERE f.status = ? " + orderLimit,
                    (rs, rowNum) -> mapFeedback(rs), statusFilter.name());
        }
        return jdbc.query(baseSql + orderLimit, (rs, rowNum) -> mapFeedback(rs));
    }

    @Transactional
    public AdminFeedbackItem updateFeedback(long callerId, long feedbackId, UpdateFeedbackStatusRequest req) {
        requireAdmin(callerId);
        String note = req.adminNote() == null || req.adminNote().isBlank() ? null : req.adminNote().trim();
        int updated = jdbc.update("""
                UPDATE user_feedback
                SET status = ?, admin_note = ?, handled_by = ?, handled_at = now()
                WHERE id = ?
                """, req.status().name(), note, callerId, feedbackId);
        if (updated == 0) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
        AdminFeedbackItem result = jdbc.query("""
                SELECT f.id, f.user_id, u.full_name, u.email, f.category, f.message,
                       f.app_version, f.platform, f.status, f.admin_note, f.handled_at, f.created_at
                FROM user_feedback f
                JOIN users u ON u.id = f.user_id
                WHERE f.id = ?
                """, (rs, rowNum) -> mapFeedback(rs), feedbackId)
                .stream()
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        adminSync.notifyAdmins();
        return result;
    }

    @Transactional(readOnly = true)
    public List<AdminUserItem> listUsers(long callerId, String query) {
        requireAdmin(callerId);
        String trimmed = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        String pattern = "%" + trimmed + "%";
        return jdbc.query("""
                SELECT u.id, u.full_name, u.email, u.phone, u.status, u.system_role, u.created_at,
                       (SELECT COUNT(*)
                        FROM family_members m
                        JOIN families f ON f.id = m.family_id
                        WHERE m.user_id = u.id
                          AND m.status = 'ACTIVE'
                          AND f.personal = false
                          AND f.deleted_at IS NULL) AS family_count
                FROM users u
                WHERE u.status <> 'DELETED'
                  AND (? = '' OR lower(u.full_name) LIKE ? OR lower(u.email) LIKE ? OR COALESCE(u.phone, '') LIKE ?)
                ORDER BY CASE WHEN u.system_role = 'ADMIN' THEN 0 ELSE 1 END, u.created_at DESC
                LIMIT 50
                """, (rs, rowNum) -> new AdminUserItem(
                rs.getLong("id"),
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("phone"),
                UserStatus.valueOf(rs.getString("status")),
                SystemRole.valueOf(rs.getString("system_role")),
                toInstant(rs.getObject("created_at", OffsetDateTime.class)),
                rs.getLong("family_count")),
                trimmed, pattern, pattern, pattern);
    }

    @Transactional
    public AdminUserItem updateUserStatus(long callerId, long targetUserId, UserStatus nextStatus) {
        requireAdmin(callerId);
        if (nextStatus != UserStatus.ACTIVE && nextStatus != UserStatus.LOCKED) {
            throw new BusinessException(ErrorCode.VALIDATION_ERROR);
        }
        if (callerId == targetUserId) {
            throw new BusinessException(ErrorCode.NOT_ON_YOURSELF);
        }
        User target = users.findById(targetUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
        if (target.getStatus() == UserStatus.DELETED) {
            throw new BusinessException(ErrorCode.ACCOUNT_INACTIVE);
        }
        if (target.getSystemRole() == SystemRole.ADMIN) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        target.setStatus(nextStatus);
        users.saveAndFlush(target);
        if (nextStatus == UserStatus.LOCKED) {
            refreshTokens.revokeAll(targetUserId);
            publisher.publishEvent(new RealtimeSyncRequested(List.of(targetUserId), List.of("Me")));
        }
        adminSync.notifyAdmins();
        Long familyCount = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM family_members m
                JOIN families f ON f.id = m.family_id
                WHERE m.user_id = ? AND m.status = 'ACTIVE' AND f.personal = false AND f.deleted_at IS NULL
                """, Long.class, targetUserId);
        return new AdminUserItem(
                target.getId(),
                target.getFullName(),
                target.getEmail(),
                target.getPhone(),
                target.getStatus(),
                target.getSystemRole(),
                target.getCreatedAt(),
                familyCount == null ? 0L : familyCount);
    }

    private static AdminFeedbackItem mapFeedback(ResultSet rs) throws SQLException {
        return new AdminFeedbackItem(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getString("full_name"),
                rs.getString("email"),
                FeedbackCategory.valueOf(rs.getString("category")),
                rs.getString("message"),
                rs.getString("app_version"),
                rs.getString("platform"),
                FeedbackStatus.valueOf(rs.getString("status")),
                rs.getString("admin_note"),
                toInstant(rs.getObject("handled_at", OffsetDateTime.class)),
                toInstant(rs.getObject("created_at", OffsetDateTime.class)));
    }

    private static Instant toInstant(OffsetDateTime odt) {
        return odt == null ? null : odt.toInstant();
    }
}
