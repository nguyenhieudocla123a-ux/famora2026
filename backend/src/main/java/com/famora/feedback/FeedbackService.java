package com.famora.feedback;

import java.time.OffsetDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.notification.realtime.AdminSyncNotifier;
import com.famora.user.UserRepository;
import com.famora.user.UserStatus;

/** Persists user feedback and bug reports so they are never lost even when mail delivery is not configured. */
@Service
public class FeedbackService {

    private static final Logger log = LoggerFactory.getLogger(FeedbackService.class);

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final AdminSyncNotifier adminSync;

    public FeedbackService(JdbcTemplate jdbc, UserRepository users, AdminSyncNotifier adminSync) {
        this.jdbc = jdbc;
        this.users = users;
        this.adminSync = adminSync;
    }

    @Transactional
    public FeedbackResponse submit(long userId, FeedbackRequest req) {
        users.findById(userId)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));

        String appVersion = blankToNull(req.appVersion());
        String platform = blankToNull(req.platform());

        FeedbackResponse saved = jdbc.queryForObject(
                """
                INSERT INTO user_feedback (user_id, category, message, app_version, platform)
                VALUES (?, ?, ?, ?, ?)
                RETURNING id, created_at
                """,
                (rs, rowNum) -> new FeedbackResponse(
                        rs.getLong("id"),
                        req.category(),
                        rs.getObject("created_at", OffsetDateTime.class).toInstant()),
                userId,
                req.category().name(),
                req.message().trim(),
                appVersion,
                platform);

        log.info("Feedback #{} submitted by user {} (category={}, platform={}, appVersion={})",
                saved != null ? saved.id() : null, userId, req.category(), platform, appVersion);
        adminSync.notifyAdmins();
        return saved;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
