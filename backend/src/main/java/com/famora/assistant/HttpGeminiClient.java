package com.famora.assistant;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Calls the Gemini API (generateContent) over HTTPS. The key travels only in the x-goog-api-key header, from
 * this server to Google; it is never logged and never reaches the app. Answers are requested as JSON matching
 * a schema, so the server can check them before anyone sees them.
 */
@Component
public class HttpGeminiClient implements GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(HttpGeminiClient.class);
    private static final String BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

    private final GeminiProperties props;
    private final JsonMapper json;
    private final HttpClient http;

    public HttpGeminiClient(GeminiProperties props, JsonMapper json) {
        this.props = props;
        this.json = json;
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    @Override
    public JsonNode generateJson(String systemInstruction, List<Turn> conversation, Map<String, Object> schema) {
        if (!props.enabled()) {
            throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction))));
        List<Map<String, Object>> contents = new ArrayList<>();
        for (Turn t : conversation) {
            contents.add(Map.of("role", t.fromUser() ? "user" : "model", "parts", List.of(Map.of("text", t.text()))));
        }
        body.put("contents", contents);
        body.put("generationConfig", Map.of(
                "responseMimeType", "application/json",
                "responseSchema", schema,
                "temperature", 0.4));

        String model = URLEncoder.encode(props.model(), StandardCharsets.UTF_8);
        HttpRequest req = HttpRequest.newBuilder(URI.create(BASE + model + ":generateContent"))
                .timeout(props.timeout() == null ? Duration.ofSeconds(30) : props.timeout())
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", props.apiKey())
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body), StandardCharsets.UTF_8))
                .build();
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() != 200) {
                // the body names the problem (bad key, unknown model, quota); never contains the key itself
                log.warn("Gemini answered HTTP {}: {}", res.statusCode(), abbreviate(res.body()));
                throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
            }
            return parse(res.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
        } catch (java.io.IOException e) {
            log.warn("Gemini could not be reached: {}", e.getMessage());
            throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
        }
    }

    /** candidates[0].content.parts[0].text holds the JSON answer; anything else is "no usable answer". */
    JsonNode parse(String responseBody) {
        try {
            JsonNode root = json.readTree(responseBody);
            JsonNode text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (!text.isString() || text.asString().isBlank()) {
                log.warn("Gemini gave no answer (finish reason {}, block reason {})",
                        root.path("candidates").path(0).path("finishReason").asString(""),
                        root.path("promptFeedback").path("blockReason").asString(""));
                throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
            }
            JsonNode answer = json.readTree(text.asString());
            if (!answer.isObject()) {
                throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
            }
            return answer;
        } catch (tools.jackson.core.JacksonException e) {
            log.warn("Gemini answer was not the JSON asked for: {}", e.getOriginalMessage());
            throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
        }
    }

    private static String abbreviate(String s) {
        return s == null ? "" : s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }
}
