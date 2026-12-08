package com.famora.admin;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record AdminOverviewResponse(
        long totalUsers,
        long activeUsers,
        long lockedUsers,
        long totalFamilies,
        long totalEvents,
        long newFeedbackCount,
        long inProgressFeedbackCount,
        long resolvedFeedbackCount,
        long dismissedFeedbackCount,
        long totalFeedbackCount,
        List<DailyActivity> dailyActivity,
        Map<String, Long> feedbackByCategory) {

    /** One Vietnam-local day of system activity for the 7-day chart. */
    public record DailyActivity(LocalDate date, long signups, long feedback, long events) {
    }
}
