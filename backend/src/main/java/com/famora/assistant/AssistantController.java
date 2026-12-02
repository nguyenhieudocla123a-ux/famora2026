package com.famora.assistant;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.famora.assistant.AssistantDtos.ChatAnswer;
import com.famora.assistant.AssistantDtos.ChatRequest;
import com.famora.assistant.AssistantDtos.KinshipAnswer;
import com.famora.assistant.AssistantDtos.RitualGuide;
import com.famora.assistant.AssistantDtos.Status;
import com.famora.common.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
public class AssistantController {

    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    /** Whether the assistant is switched on (a Gemini key is configured): the app hides its buttons if not. */
    @GetMapping("/api/assistant/status")
    public Status status() {
        return new Status(assistant.enabled());
    }

    @PostMapping("/api/families/{familyId}/assistant/chat")
    public ChatAnswer chat(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @Valid @RequestBody ChatRequest req) {
        return assistant.chat(familyId, CurrentUser.id(jwt), req.messages(), req.weatherContext());
    }

    @PostMapping("/api/families/{familyId}/events/{eventId}/ritual-guide")
    public RitualGuide ritualGuide(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @PathVariable long eventId) {
        return assistant.ritualGuide(familyId, CurrentUser.id(jwt), eventId);
    }

    @GetMapping("/api/families/{familyId}/persons/{fromId}/kinship/{toId}")
    public KinshipAnswer kinship(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @PathVariable long fromId, @PathVariable long toId) {
        return assistant.kinship(familyId, CurrentUser.id(jwt), fromId, toId);
    }
}
