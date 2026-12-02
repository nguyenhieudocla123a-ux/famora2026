package com.famora.assistant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

import tools.jackson.databind.json.JsonMapper;

/** Reading Gemini's answers; no network. */
class HttpGeminiClientTest {

    final HttpGeminiClient client = new HttpGeminiClient(
            new GeminiProperties("k", "gemini-test", "", Duration.ofSeconds(5), 40), JsonMapper.builder().build());

    @Test
    @DisplayName("Câu trả lời JSON nằm trong candidates[0].content.parts[0].text")
    void readsTheJsonAnswer() {
        String body = """
                {"candidates": [{"content": {"parts": [{"text": "{\\"reply\\": \\"Chào bạn\\"}"}]},
                 "finishReason": "STOP"}]}""";
        assertThat(client.parse(body).path("reply").asString()).isEqualTo("Chào bạn");
    }

    @Test
    @DisplayName("Bị chặn, rỗng hoặc không phải JSON: AI_UNAVAILABLE")
    void unusableAnswers() {
        for (String body : List.of(
                "{\"promptFeedback\": {\"blockReason\": \"SAFETY\"}}",
                "{\"candidates\": [{\"content\": {\"parts\": [{\"text\": \"xin chào\"}]}}]}",
                "{\"candidates\": [{\"content\": {\"parts\": [{\"text\": \"[1, 2]\"}]}}]}",
                "không phải json")) {
            assertThatThrownBy(() -> client.parse(body)).isInstanceOfSatisfying(BusinessException.class,
                    e -> assertThat(e.code()).isEqualTo(ErrorCode.AI_UNAVAILABLE));
        }
    }

    @Test
    @DisplayName("Quá tải (503, 500, 429) thì thử lại; sai key hay yêu cầu sai (400, 403) thì không")
    void whichErrorsAreRetried() {
        assertThat(HttpGeminiClient.busy(503)).isTrue();
        assertThat(HttpGeminiClient.busy(429)).isTrue();
        assertThat(HttpGeminiClient.busy(400)).isFalse();
        assertThat(HttpGeminiClient.busy(403)).isFalse();
    }

    @Test
    @DisplayName("Chưa có GEMINI_API_KEY: không gọi mạng, báo AI_UNAVAILABLE")
    void noKeyNoCall() {
        HttpGeminiClient off = new HttpGeminiClient(new GeminiProperties("", "m", null, null, null),
                JsonMapper.builder().build());
        assertThatThrownBy(() -> off.generateJson("x", List.of(), Map.of()))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.AI_UNAVAILABLE));
    }
}
