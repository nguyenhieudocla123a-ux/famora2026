package com.famora.assistant;

import java.util.List;
import java.util.Map;

import tools.jackson.databind.JsonNode;

/**
 * One question to Gemini, one JSON answer back. An interface so tests can stand in for Gemini (no network,
 * no cost). Implementations throw BusinessException(AI_UNAVAILABLE) for anything that is not a usable answer.
 */
public interface GeminiClient {

    /**
     * @param systemInstruction the rules and the family's facts
     * @param conversation      earlier turns, oldest first, ending with the person's question
     * @param responseSchema    the shape the answer must have (Gemini's OpenAPI subset)
     */
    JsonNode generateJson(String systemInstruction, List<Turn> conversation, Map<String, Object> responseSchema);

    /** One message: from the person ({@code fromUser}) or from the assistant. */
    record Turn(boolean fromUser, String text) {
    }
}
