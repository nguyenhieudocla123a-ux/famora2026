package com.famora.support;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import com.famora.assistant.GeminiClient;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Stands in for Gemini in tests: no network, no cost. A test queues the JSON answers it wants and can read back
 * exactly what would have been sent to Google.
 */
@TestConfiguration(proxyBeanMethods = false)
public class FakeGeminiConfig {

    @Bean
    @Primary
    FakeGemini fakeGemini() {
        return new FakeGemini();
    }

    public static class FakeGemini implements GeminiClient {

        private static final JsonMapper JSON = JsonMapper.builder().build();
        private final Deque<String> answers = new ArrayDeque<>();
        private final List<String> instructions = new ArrayList<>();
        private final List<List<Turn>> conversations = new ArrayList<>();

        /** The next answer, as Gemini's JSON text. */
        public synchronized void answer(String json) {
            answers.add(json);
        }

        public synchronized void reset() {
            answers.clear();
            instructions.clear();
            conversations.clear();
        }

        public synchronized String lastInstruction() {
            return instructions.isEmpty() ? null : instructions.get(instructions.size() - 1);
        }

        public synchronized List<Turn> lastConversation() {
            return conversations.isEmpty() ? null : conversations.get(conversations.size() - 1);
        }

        public synchronized int calls() {
            return instructions.size();
        }

        @Override
        public synchronized JsonNode generateJson(String systemInstruction, List<Turn> conversation,
                Map<String, Object> responseSchema) {
            instructions.add(systemInstruction);
            conversations.add(List.copyOf(conversation));
            String next = answers.poll();
            if (next == null) {
                throw new BusinessException(ErrorCode.AI_UNAVAILABLE);
            }
            return JSON.readTree(next);
        }
    }
}
