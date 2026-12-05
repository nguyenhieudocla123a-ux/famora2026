package com.famora.family;

import java.time.Clock;
import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.common.photo.PhotoBytes;
import com.famora.family.dto.FamilySummary;
import com.famora.notification.realtime.RealtimeSyncRequested;

/**
 * The family's own photo, shown next to its name. Only an OWNER or ADMIN may change it (the same rule as renaming the
 * family). The bytes stay in {@code family_photos}; the family's avatarUrl becomes
 * {@code /api/families/{id}/photo?v=...}, which only its members can open.
 */
@Service
public class FamilyPhotoService {

    private final JdbcTemplate jdbc;
    private final FamilyRepository families;
    private final FamilyMemberRepository members;
    private final FamilyAccessService access;
    private final ApplicationEventPublisher publisher;
    private final Clock clock;

    public FamilyPhotoService(JdbcTemplate jdbc, FamilyRepository families, FamilyMemberRepository members,
            FamilyAccessService access, ApplicationEventPublisher publisher, Clock clock) {
        this.jdbc = jdbc;
        this.families = families;
        this.members = members;
        this.access = access;
        this.publisher = publisher;
        this.clock = clock;
    }

    public static String urlPrefix(long familyId) {
        return "/api/families/" + familyId + "/photo";
    }

    @Transactional
    public FamilySummary save(long familyId, long userId, String base64) {
        FamilyMember me = access.require(familyId, userId, FamilyRole.ADMIN);
        Family family = find(familyId);
        PhotoBytes.Decoded photo = PhotoBytes.decode(base64);
        jdbc.update("""
                INSERT INTO family_photos (family_id, content_type, data, updated_at) VALUES (?, ?, ?, now())
                ON CONFLICT (family_id) DO UPDATE
                SET content_type = excluded.content_type, data = excluded.data, updated_at = now()""",
                familyId, photo.contentType(), photo.data());
        // ?v= changes every time, so phones do not keep showing the old picture from their cache
        family.setAvatarUrl(urlPrefix(familyId) + "?v=" + clock.millis());
        families.saveAndFlush(family);
        announce(familyId);
        return FamilyService.summary(family, me.getRole(), members.countActive(familyId));
    }

    /** Back to the first letter of the family's name. */
    @Transactional
    public FamilySummary remove(long familyId, long userId) {
        FamilyMember me = access.require(familyId, userId, FamilyRole.ADMIN);
        Family family = find(familyId);
        jdbc.update("DELETE FROM family_photos WHERE family_id = ?", familyId);
        family.setAvatarUrl(null);
        families.saveAndFlush(family);
        announce(familyId);
        return FamilyService.summary(family, me.getRole(), members.countActive(familyId));
    }

    /** The photo, for members only; outsiders get the same 404 as for a family that does not exist. */
    @Transactional(readOnly = true)
    public PhotoBytes.Decoded load(long familyId, long viewerId) {
        access.requireMember(familyId, viewerId);
        return jdbc.query("SELECT content_type, data FROM family_photos WHERE family_id = ?",
                (rs, i) -> new PhotoBytes.Decoded(rs.getString(1), rs.getBytes(2)), familyId).stream().findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.PHOTO_NOT_FOUND));
    }

    private Family find(long familyId) {
        return families.findByIdAndDeletedAtIsNull(familyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FAMILY_NOT_FOUND));
    }

    private void announce(long familyId) {
        publisher.publishEvent(
                new RealtimeSyncRequested(access.activeUserIds(familyId), List.of("Families", "Family")));
    }
}
