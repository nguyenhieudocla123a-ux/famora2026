package com.famora.family;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.family.dto.FamilyRequests;
import com.famora.family.dto.FamilySummary;
import com.famora.notification.realtime.AdminSyncNotifier;
import com.famora.notification.realtime.RealtimeSyncRequested;

/** Creating, reading, editing and dissolving families. Every method checks access first. */
@Service
public class FamilyService {

    private final FamilyRepository families;
    private final FamilyMemberRepository members;
    private final FamilyAccessService access;
    private final ApplicationEventPublisher publisher;
    private final AdminSyncNotifier adminSync;
    private final Clock clock;

    public FamilyService(FamilyRepository families, FamilyMemberRepository members, FamilyAccessService access,
            ApplicationEventPublisher publisher, AdminSyncNotifier adminSync, Clock clock) {
        this.families = families;
        this.members = members;
        this.access = access;
        this.publisher = publisher;
        this.adminSync = adminSync;
        this.clock = clock;
    }

    /** The creator becomes OWNER in the same transaction, so a family never exists without its owner. */
    @Transactional
    public FamilySummary create(long userId, FamilyRequests.CreateFamily req) {
        boolean memberCanCreate = req.memberCanCreateEvents() == null || req.memberCanCreateEvents();
        Family family = families.save(new Family(req.name().trim(), blankToNull(req.description()), memberCanCreate,
                userId));
        members.save(new FamilyMember(family.getId(), userId, FamilyRole.OWNER, blankToNull(req.nickname()),
                Instant.now(clock)));
        adminSync.notifyAdmins();
        return summary(family, FamilyRole.OWNER, 1);
    }

    @Transactional(readOnly = true)
    public List<FamilySummary> listMine(long userId) {
        return members.listFamiliesOf(userId);
    }

    /** Returns the user's private personal calendar, creating it lazily on first access. */
    @Transactional
    public FamilySummary getOrCreatePersonal(long userId) {
        Family personal = families.findFirstByCreatedByAndPersonalTrueAndDeletedAtIsNull(userId)
                .orElseGet(() -> {
                    Family created = families.save(Family.personalFor(userId));
                    members.save(new FamilyMember(created.getId(), userId, FamilyRole.OWNER, null, Instant.now(clock)));
                    return created;
                });
        return summary(personal, FamilyRole.OWNER, 1);
    }

    @Transactional(readOnly = true)
    public FamilySummary get(long familyId, long userId) {
        FamilyMember me = access.requireMember(familyId, userId);
        return summary(load(familyId), me.getRole(), members.countActive(familyId));
    }

    @Transactional
    public FamilySummary update(long familyId, long userId, FamilyRequests.UpdateFamily req) {
        FamilyMember me = access.require(familyId, userId, FamilyRole.ADMIN);
        Family family = load(familyId);
        family.update(req.name().trim(), blankToNull(req.description()), req.memberCanCreateEvents());
        families.saveAndFlush(family);
        publisher.publishEvent(
                new RealtimeSyncRequested(access.activeUserIds(familyId), List.of("Families", "Family")));
        return summary(family, me.getRole(), members.countActive(familyId));
    }

    /** Soft delete: the family disappears for everyone, invitation codes stop working, history is kept. */
    @Transactional
    public void dissolve(long familyId, long userId) {
        access.require(familyId, userId, FamilyRole.OWNER);
        List<Long> affectedUsers = access.activeUserIds(familyId);
        Family family = load(familyId);
        family.dissolve(Instant.now(clock));
        families.saveAndFlush(family);
        publisher.publishEvent(
                new RealtimeSyncRequested(affectedUsers, List.of("Families", "Family", "Members", "Events")));
        adminSync.notifyAdmins();
    }

    /** Idempotently adds a user as an active member of the family and returns their FamilyMember id. */
    @Transactional
    public Long ensureMember(long familyId, long userId, FamilyRole role, String nickname) {
        return members.findActive(familyId, userId)
                .map(FamilyMember::getId)
                .orElseGet(() -> {
                    FamilyMember saved = members.saveAndFlush(
                            new FamilyMember(familyId, userId, role, blankToNull(nickname), Instant.now(clock)));
                    return saved.getId();
                });
    }

    @Transactional(readOnly = true)
    public List<Family> listNonPersonalActiveFamilies() {
        return families.findByPersonalFalseAndDeletedAtIsNull();
    }

    private Family load(long familyId) {
        return families.findByIdAndDeletedAtIsNull(familyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FAMILY_NOT_FOUND));
    }

    static FamilySummary summary(Family f, FamilyRole myRole, long memberCount) {
        return new FamilySummary(f.getId(), f.getName(), f.getDescription(), myRole, memberCount,
                f.isMemberCanCreateEvents(), f.getAvatarUrl());
    }

    static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
