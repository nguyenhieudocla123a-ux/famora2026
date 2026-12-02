package com.famora.assistant;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AssistantDtos {

    private AssistantDtos() {
    }

    public enum Role {
        USER,
        ASSISTANT
    }

    /** One message of the conversation; the app keeps the conversation and sends its recent part each time. */
    public record ChatMessage(
            @NotNull(message = "Thiếu người nói") Role role,
            @NotBlank(message = "Nhập câu hỏi") @Size(max = 1500, message = "Câu hỏi tối đa 1500 ký tự") String text) {
    }

    public record ChatRequest(
            @NotEmpty(message = "Nhập câu hỏi") @Size(max = 12, message = "Gửi tối đa 12 tin nhắn gần nhất")
            List<@Valid ChatMessage> messages,
            @Size(max = 600, message = "Thông tin thời tiết quá dài") String weatherContext) {
    }

    /**
     * A ready-to-save event the assistant filled in from one sentence; the same shape the app sends to
     * POST /events. Nothing is saved until the person taps "Lưu".
     */
    public record EventDraft(String type, String title, String description, String location, String calendarType,
            String solarDate, Integer lunarDay, Integer lunarMonth, Integer lunarYear, String startTime,
            String recurrence) {
    }

    public record ChatAnswer(String reply, EventDraft eventDraft) {
    }

    /** A prayer text and offering tray for one ritual day, as a reference to adapt. */
    public record RitualGuide(String title, String prayer, List<String> offerings, List<String> steps, String notes) {
    }

    /**
     * How two people in the tree address each other. {@code path} is exact (from the tree); the terms come from
     * the assistant and are absent when it is off.
     */
    public record KinshipAnswer(long fromId, long toId, String fromName, String toName, String path,
            String fromCallsTo, String toCallsFrom, String explanation) {
    }

    public record Status(boolean enabled) {
    }
}
