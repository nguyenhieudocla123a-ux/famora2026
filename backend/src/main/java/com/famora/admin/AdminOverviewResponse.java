package com.famora.admin;

public record AdminOverviewResponse(
        long totalUsers,
        long activeUsers,
        long lockedUsers,
        long totalFamilies,
        long totalEvents,
        long newFeedbackCount,
        long inProgressFeedbackCount,
        long totalFeedbackCount) {
}
