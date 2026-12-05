package com.famora.family.dto;

import com.famora.family.FamilyRole;

/**
 * A family as the caller sees it, including the caller's own role there. {@code avatarUrl} is the family photo
 * ({@code /api/families/{id}/photo?v=...}) or null, in which case the app shows the first letter of the name.
 */
public record FamilySummary(Long id, String name, String description, FamilyRole myRole, long memberCount,
        boolean memberCanCreateEvents, String avatarUrl) {
}
