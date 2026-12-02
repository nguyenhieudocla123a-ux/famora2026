package com.famora.assistant;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * famora.gemini.* settings.
 *
 * @param apiKey          GEMINI_API_KEY: stays on the server, never sent to the app. Blank turns the assistant off.
 * @param model           e.g. gemini-3.8-flash
 * @param timeout         how long one answer may take
 * @param requestsPerHour per person, all assistant features together (each call costs money)
 */
@ConfigurationProperties(prefix = "famora.gemini")
public record GeminiProperties(String apiKey, String model, Duration timeout, Integer requestsPerHour) {

    public boolean enabled() {
        return apiKey != null && !apiKey.isBlank();
    }

    public int hourlyLimit() {
        return requestsPerHour == null ? 40 : requestsPerHour;
    }
}
