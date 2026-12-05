package com.famora.user;

import java.time.Clock;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.common.photo.PhotoBytes;
import com.famora.family.FamilyAccessService;
import com.famora.notification.realtime.RealtimeSyncRequested;

/**
 * A person's own avatar photo (from the camera or the gallery). The bytes stay in {@code user_photos}; the user's
 * avatarUrl becomes {@code /api/users/{id}/photo?v=...}, which only that person and their family can open.
 */
@Service
public class UserPhotoService {

    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final FamilyAccessService access;
    private final ApplicationEventPublisher publisher;
    private final Clock clock;

    public UserPhotoService(JdbcTemplate jdbc, UserRepository users, FamilyAccessService access,
            ApplicationEventPublisher publisher, Clock clock) {
        this.jdbc = jdbc;
        this.users = users;
        this.access = access;
        this.publisher = publisher;
        this.clock = clock;
    }

    public record Photo(String contentType, byte[] data) {
    }

    public static String urlPrefix(long userId) {
        return "/api/users/" + userId + "/photo";
    }

    @Transactional
    public UserResponse save(long userId, String base64) {
        User user = users.findById(userId).filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_TOKEN));
        PhotoBytes.Decoded photo = PhotoBytes.decode(base64);
        jdbc.update("""
                INSERT INTO user_photos (user_id, content_type, data, updated_at) VALUES (?, ?, ?, now())
                ON CONFLICT (user_id) DO UPDATE
                SET content_type = excluded.content_type, data = excluded.data, updated_at = now()""",
                userId, photo.contentType(), photo.data());
        user.setAvatarUrl(urlPrefix(userId) + "?v=" + clock.millis());
        users.saveAndFlush(user);
        announce(userId);
        return UserResponse.from(user);
    }

    /** The photo, for the person themself or someone in one of their families; nobody else learns it exists. */
    @Transactional(readOnly = true)
    public Photo load(long viewerId, long ownerId) {
        if (viewerId != ownerId) {
            Set<Long> shared = new HashSet<>(access.activeFamilyIds(viewerId));
            shared.retainAll(access.activeFamilyIds(ownerId));
            if (shared.isEmpty()) {
                throw new BusinessException(ErrorCode.PHOTO_NOT_FOUND);
            }
        }
        return jdbc.query("SELECT content_type, data FROM user_photos WHERE user_id = ?",
                (rs, i) -> new Photo(rs.getString(1), rs.getBytes(2)), ownerId).stream().findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.PHOTO_NOT_FOUND));
    }

    /** Called when someone switches to a drawn face or a link: their old photo is not kept around. */
    @Transactional
    public void forget(long userId) {
        jdbc.update("DELETE FROM user_photos WHERE user_id = ?", userId);
    }

    private void announce(long userId) {
        Set<Long> affected = new LinkedHashSet<>();
        affected.add(userId);
        for (Long familyId : access.activeFamilyIds(userId)) {
            affected.addAll(access.activeUserIds(familyId));
        }
        publisher.publishEvent(new RealtimeSyncRequested(affected, List.of("Me", "Members")));
    }
}
