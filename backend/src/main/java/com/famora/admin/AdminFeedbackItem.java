package com.famora.admin;

import java.time.Instant;

import com.famora.feedback.FeedbackCategory;
import com.famora.feedback.FeedbackStatus;

public record AdminFeedbackItem(
        Long id,
        Long userId,
        String userFullName,
        String userEmail,
        FeedbackCategory category,
        String message,
        String appVersion,
        String platform,
        FeedbackStatus status,
        String adminNote,
        Instant handledAt,
        Instant createdAt) {
}
