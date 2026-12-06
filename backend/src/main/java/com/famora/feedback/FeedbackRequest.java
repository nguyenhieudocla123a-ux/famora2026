package com.famora.feedback;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FeedbackRequest(
        @NotNull(message = "Vui lòng chọn loại phản hồi") FeedbackCategory category,
        @NotBlank(message = "Vui lòng nhập nội dung góp ý")
        @Size(min = 5, max = 2000, message = "Nội dung phản hồi cần từ 5 đến 2000 ký tự") String message,
        @Size(max = 32) String appVersion,
        @Size(max = 32) String platform) {
}
