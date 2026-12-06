package com.famora.admin;

import com.famora.feedback.FeedbackStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateFeedbackStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái") FeedbackStatus status,
        @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự") String adminNote) {
}
