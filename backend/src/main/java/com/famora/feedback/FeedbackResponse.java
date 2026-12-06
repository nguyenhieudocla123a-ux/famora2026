package com.famora.feedback;

import java.time.Instant;

public record FeedbackResponse(Long id, FeedbackCategory category, Instant createdAt) {
}
