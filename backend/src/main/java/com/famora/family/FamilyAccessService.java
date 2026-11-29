package com.famora.family;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

/**
 * The one place that answers "may this user do this in this family?".
 * <ul>
 * <li>Not an active member (or the family is gone): 404, so outsiders cannot even learn the family exists.</li>
 * <li>A member whose role is too low: 403.</li>
 * </ul>
 * Other modules (events, persons, reminders) call this before touching anything inside a family.
 */
@Service("familyAccess")
public class FamilyAccessService {

    private final FamilyMemberRepository members;
    private final FamilyRepository families;

    public FamilyAccessService(FamilyMemberRepository members, FamilyRepository families) {
        this.members = members;
        this.families = families;
    }

    /** Returns the caller's membership if their role is at least {@code minimum}. */
    @Transactional(readOnly = true)
    public FamilyMember require(long familyId, long userId, FamilyRole minimum) {
        FamilyMember me = members.findActive(familyId, userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.FAMILY_NOT_FOUND));
        if (!me.getRole().atLeast(minimum)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        return me;
    }

    @Transactional(readOnly = true)
    public FamilyMember requireMember(long familyId, long userId) {
        return require(familyId, userId, FamilyRole.MEMBER);
    }

    /** User ids of everyone currently in the family: who receives the family's reminders. */
    @Transactional(readOnly = true)
    public java.util.List<Long> activeUserIds(long familyId) {
        return members.listActive(familyId).stream().map(com.famora.family.dto.MemberResponse::userId).toList();
    }

    /** Everyone currently in the family, with names and nicknames. */
    @Transactional(readOnly = true)
    public java.util.List<com.famora.family.dto.MemberResponse> activeMembers(long familyId) {
        return members.listActive(familyId);
    }

    /** Ids of the live families the user is currently in. */
    @Transactional(readOnly = true)
    public java.util.List<Long> activeFamilyIds(long userId) {
        return members.listFamiliesOf(userId).stream().map(com.famora.family.dto.FamilySummary::id).toList();
    }

    /** Still an active member of a family that still exists (checked again right before sending). */
    @Transactional(readOnly = true)
    public boolean isActiveUser(long familyId, long userId) {
        return members.findActive(familyId, userId).isPresent();
    }

    /** Whether {@code memberId} is an active member of this very family (for linking a profile to an account). */
    @Transactional(readOnly = true)
    public boolean isActiveMemberOf(long familyId, long memberId) {
        return members.findActiveInFamily(memberId, familyId).isPresent();
    }

    /** OWNER and ADMIN always; a MEMBER only when the family allows members to add events. */
    @Transactional(readOnly = true)
    public FamilyMember requireCanCreateEvents(long familyId, long userId) {
        FamilyMember me = requireMember(familyId, userId);
        boolean allowed = me.getRole().atLeast(FamilyRole.ADMIN)
                || families.findById(familyId).map(Family::isMemberCanCreateEvents).orElse(false);
        if (!allowed) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        return me;
    }

    /** OWNER and ADMIN edit every event; a MEMBER only the events they created. */
    @Transactional(readOnly = true)
    public FamilyMember requireCanEditEvent(long familyId, long userId, long eventCreatorId) {
        FamilyMember me = requireMember(familyId, userId);
        if (!me.getRole().atLeast(FamilyRole.ADMIN) && eventCreatorId != userId) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        return me;
    }
}
