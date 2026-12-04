package com.famora.person;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.calendar.event.EventDtos.EventRequest;
import com.famora.calendar.event.EventEnums.CalendarType;
import com.famora.calendar.event.EventEnums.EventType;
import com.famora.calendar.event.EventEnums.Recurrence;
import com.famora.calendar.event.EventService;
import com.famora.calendar.lunar.LunarCalendar;
import com.famora.calendar.lunar.LunarDate;
import com.famora.calendar.occurrence.OccurrenceCalculator;
import com.famora.common.config.ClockConfig;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.family.FamilyAccessService;
import com.famora.family.FamilyRole;
import com.famora.family.dto.MemberResponse;
import com.famora.notification.realtime.RealtimeSyncRequested;
import com.famora.person.PersonDtos.PersonRequest;
import com.famora.person.PersonDtos.PersonResponse;

/** Relatives' profiles: every member reads them, OWNER and ADMIN manage them (permission matrix). */
@Service
public class PersonService {

    private final FamilyPersonRepository persons;
    private final FamilyAccessService access;
    private final EventService events;
    private final ApplicationEventPublisher publisher;
    private final Clock clock;

    public PersonService(FamilyPersonRepository persons, FamilyAccessService access, EventService events,
            ApplicationEventPublisher publisher, Clock clock) {
        this.persons = persons;
        this.access = access;
        this.events = events;
        this.publisher = publisher;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<PersonResponse> list(long familyId, long userId) {
        access.requireMember(familyId, userId);
        LocalDate today = today();
        return persons.listOf(familyId).stream().map(p -> response(p, today, null)).toList();
    }

    @Transactional(readOnly = true)
    public PersonResponse get(long familyId, long userId, long personId) {
        access.requireMember(familyId, userId);
        return response(load(familyId, personId), today(), null);
    }

    @Transactional
    public PersonResponse create(long familyId, long userId, PersonRequest req) {
        access.require(familyId, userId, FamilyRole.ADMIN);
        Map<Long, FamilyPerson> activeById = activeMap(familyId);
        FamilyPerson person = new FamilyPerson(familyId);
        apply(person, familyId, req, activeById);
        persons.saveAndFlush(person);
        syncSpouseLinks(person, null, req.spouseId(), activeById);
        Long eventId = null;
        if (Boolean.TRUE.equals(req.createAnniversary())) {
            eventId = createAnniversary(familyId, userId, person);
        }
        publisher.publishEvent(
                new RealtimeSyncRequested(access.activeUserIds(familyId),
                        List.of("Families", "Family", "Persons", "Events")));
        return response(person, today(), eventId);
    }

    @Transactional
    public PersonResponse update(long familyId, long userId, long personId, PersonRequest req) {
        access.require(familyId, userId, FamilyRole.ADMIN);
        Map<Long, FamilyPerson> activeById = activeMap(familyId);
        FamilyPerson person = activeById.get(personId);
        if (person == null) {
            throw new BusinessException(ErrorCode.PERSON_NOT_FOUND);
        }
        Long oldSpouseId = person.getSpouseId();
        apply(person, familyId, req, activeById);
        persons.saveAndFlush(person);
        syncSpouseLinks(person, oldSpouseId, req.spouseId(), activeById);
        publisher.publishEvent(
                new RealtimeSyncRequested(access.activeUserIds(familyId),
                        List.of("Families", "Family", "Persons", "Events")));
        return response(person, today(), null);
    }

    /** Idempotently creates a FamilyPerson profile for every active family member not yet on the tree. */
    @Transactional
    public List<PersonResponse> syncMembers(long familyId, long userId) {
        access.require(familyId, userId, FamilyRole.ADMIN);
        List<MemberResponse> activeMembers = access.activeMembers(familyId);
        boolean added = false;
        for (MemberResponse m : activeMembers) {
            if (!persons.memberTaken(m.id(), null)) {
                FamilyPerson p = new FamilyPerson(familyId);
                p.apply(m.id(), m.fullName().trim(), blankToNull(m.nickname()), null, null, false, null, null, null,
                        false, null, null, null, null);
                persons.save(p);
                added = true;
            }
        }
        if (added) {
            persons.flush();
            publisher.publishEvent(
                    new RealtimeSyncRequested(access.activeUserIds(familyId), List.of("Persons")));
        }
        LocalDate today = today();
        return persons.listOf(familyId).stream().map(p -> response(p, today, null)).toList();
    }

    /** Soft delete; events about this relative stay, and family tree pointers to them are cleared cleanly. */
    @Transactional
    public void delete(long familyId, long userId, long personId) {
        access.require(familyId, userId, FamilyRole.ADMIN);
        FamilyPerson person = load(familyId, personId);
        for (FamilyPerson other : persons.listOf(familyId)) {
            if (!Objects.equals(other.getId(), personId) && other.unlinkRelative(personId)) {
                persons.save(other);
            }
        }
        person.delete(Instant.now(clock));
        persons.saveAndFlush(person);
        events.unlinkPerson(person.getId());
        publisher.publishEvent(
                new RealtimeSyncRequested(access.activeUserIds(familyId),
                        List.of("Families", "Family", "Persons", "Events")));
    }

    private void apply(FamilyPerson person, long familyId, PersonRequest req, Map<Long, FamilyPerson> activeById) {
        boolean deceased = Boolean.TRUE.equals(req.deceased());
        boolean leap = Boolean.TRUE.equals(req.deathLunarLeap());
        boolean anyDeath = req.deathDateSolar() != null || req.deathLunarDay() != null || req.deathLunarMonth() != null;
        if (!deceased && anyDeath) {
            throw new BusinessException(ErrorCode.DEATH_DETAILS_FOR_LIVING);
        }
        if ((req.deathLunarDay() == null) != (req.deathLunarMonth() == null)) {
            throw new BusinessException(ErrorCode.DEATH_DATES_DISAGREE);
        }
        Integer lunarDay = req.deathLunarDay();
        Integer lunarMonth = req.deathLunarMonth();
        if (req.deathDateSolar() != null) {
            // the solar date decides; a lunar date sent along must agree with it
            int year = req.deathDateSolar().getYear();
            if (year <= LunarCalendar.MIN_YEAR || year >= LunarCalendar.MAX_YEAR) {
                throw new BusinessException(ErrorCode.DATE_OUT_OF_RANGE);
            }
            LunarDate l = LunarCalendar.toLunar(req.deathDateSolar());
            if (lunarDay != null && (lunarDay != l.day() || lunarMonth != l.month() || leap != l.leap())) {
                throw new BusinessException(ErrorCode.DEATH_DATES_DISAGREE);
            }
            lunarDay = l.day();
            lunarMonth = l.month();
            leap = l.leap();
        } else if (lunarDay == null) {
            leap = false;
        }
        if (req.memberId() != null) {
            if (!access.isActiveMemberOf(familyId, req.memberId())) {
                throw new BusinessException(ErrorCode.MEMBER_NOT_FOUND);
            }
            if (persons.memberTaken(req.memberId(), person.getId())) {
                throw new BusinessException(ErrorCode.MEMBER_ALREADY_LINKED);
            }
        }
        validateRelations(person.getId(), req.gender(), req.fatherId(), req.motherId(), req.spouseId(), activeById);
        person.apply(req.memberId(), req.fullName().trim(), blankToNull(req.nickname()), req.gender(),
                req.birthDateSolar(), deceased, req.deathDateSolar(), lunarDay, lunarMonth, leap,
                req.fatherId(), req.motherId(), req.spouseId(), req.generation());
    }

    /**
     * Validates family tree graph invariants:
     * 1. Relative IDs belong to the same family and are active.
     * 2. No self-links, duplicate parents, parent-as-spouse links, or incompatible parent/spouse genders.
     * 3. Acyclic ancestry (DFS cycle check on parent links), no ancestor/descendant marriage,
     *    and no consanguineous marriage (shared blood ancestor anywhere in the tree).
     */
    private static void validateRelations(Long selfId, FamilyPerson.Gender selfGender, Long fatherId, Long motherId,
            Long spouseId, Map<Long, FamilyPerson> activeById) {
        for (Long relId : new Long[] { fatherId, motherId, spouseId }) {
            if (relId != null && !activeById.containsKey(relId)) {
                throw new BusinessException(ErrorCode.PERSON_NOT_FOUND);
            }
            if (relId != null && Objects.equals(relId, selfId)) {
                throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
            }
        }
        if (fatherId != null && Objects.equals(fatherId, motherId)) {
            throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
        }
        if (fatherId != null && activeById.get(fatherId).getGender() == FamilyPerson.Gender.FEMALE) {
            throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
        }
        if (motherId != null && activeById.get(motherId).getGender() == FamilyPerson.Gender.MALE) {
            throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
        }
        if (spouseId != null && (Objects.equals(spouseId, fatherId) || Objects.equals(spouseId, motherId))) {
            throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
        }
        if (spouseId != null && selfGender != null && selfGender != FamilyPerson.Gender.OTHER) {
            FamilyPerson.Gender spouseGender = activeById.get(spouseId).getGender();
            if (spouseGender != null && spouseGender != FamilyPerson.Gender.OTHER && spouseGender == selfGender) {
                throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
            }
        }
        if (selfId != null) {
            if (isAncestorOrEqual(selfId, fatherId, activeById) || isAncestorOrEqual(selfId, motherId, activeById)) {
                throw new BusinessException(ErrorCode.TREE_CYCLE_DETECTED);
            }
            if (spouseId != null && (isAncestorOrEqual(selfId, spouseId, activeById)
                    || isAncestorOrEqual(spouseId, selfId, activeById))) {
                throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
            }
        } else if (spouseId != null) {
            if (isAncestorOrEqual(spouseId, fatherId, activeById) || isAncestorOrEqual(spouseId, motherId, activeById)) {
                throw new BusinessException(ErrorCode.INVALID_TREE_RELATION);
            }
        }

        if (spouseId != null) {
            Set<Long> selfLineage = collectLineage(selfId, fatherId, motherId, activeById);
            FamilyPerson spouse = activeById.get(spouseId);
            Set<Long> spouseLineage = collectLineage(spouseId, spouse.getFatherId(), spouse.getMotherId(), activeById);
            for (Long anc : selfLineage) {
                if (spouseLineage.contains(anc)) {
                    throw new BusinessException(ErrorCode.CONSANGUINEOUS_MARRIAGE);
                }
            }
        }

        // Also ensure changing this person's parents does not make any existing descendant/relative marriage consanguineous
        if (selfId != null && (fatherId != null || motherId != null)) {
            for (FamilyPerson p : activeById.values()) {
                Long partnerId = p.getSpouseId();
                if (partnerId == null || Objects.equals(p.getId(), selfId) || Objects.equals(partnerId, selfId)) {
                    continue;
                }
                if (p.getId() > partnerId || !activeById.containsKey(partnerId)) {
                    continue;
                }
                FamilyPerson partner = activeById.get(partnerId);
                Set<Long> leftLineage = collectLineageWithOverride(
                        p.getId(), selfId, fatherId, motherId, activeById);
                Set<Long> rightLineage = collectLineageWithOverride(
                        partner.getId(), selfId, fatherId, motherId, activeById);
                for (Long anc : leftLineage) {
                    if (rightLineage.contains(anc)) {
                        throw new BusinessException(ErrorCode.CONSANGUINEOUS_MARRIAGE);
                    }
                }
            }
        }
    }

    private static Set<Long> collectLineage(Long selfId, Long fatherId, Long motherId,
            Map<Long, FamilyPerson> activeById) {
        Set<Long> visited = new HashSet<>();
        if (selfId != null) {
            visited.add(selfId);
        }
        Deque<Long> stack = new ArrayDeque<>();
        if (fatherId != null) {
            stack.push(fatherId);
        }
        if (motherId != null) {
            stack.push(motherId);
        }
        while (!stack.isEmpty()) {
            Long current = stack.pop();
            if (!visited.add(current)) {
                continue;
            }
            FamilyPerson node = activeById.get(current);
            if (node != null) {
                if (node.getFatherId() != null) {
                    stack.push(node.getFatherId());
                }
                if (node.getMotherId() != null) {
                    stack.push(node.getMotherId());
                }
            }
        }
        return visited;
    }

    private static Set<Long> collectLineageWithOverride(Long startId, Long overrideId, Long overrideFatherId,
            Long overrideMotherId, Map<Long, FamilyPerson> activeById) {
        Set<Long> visited = new HashSet<>();
        Deque<Long> stack = new ArrayDeque<>();
        stack.push(startId);
        while (!stack.isEmpty()) {
            Long current = stack.pop();
            if (!visited.add(current)) {
                continue;
            }
            Long fId;
            Long mId;
            if (Objects.equals(current, overrideId)) {
                fId = overrideFatherId;
                mId = overrideMotherId;
            } else {
                FamilyPerson node = activeById.get(current);
                fId = node != null ? node.getFatherId() : null;
                mId = node != null ? node.getMotherId() : null;
            }
            if (fId != null) {
                stack.push(fId);
            }
            if (mId != null) {
                stack.push(mId);
            }
        }
        return visited;
    }

    /** True if {@code candidateAncestor} is reachable walking up parent pointers from {@code startId}. */
    private static boolean isAncestorOrEqual(Long candidateAncestor, Long startId, Map<Long, FamilyPerson> activeById) {
        if (candidateAncestor == null || startId == null) {
            return false;
        }
        Deque<Long> stack = new ArrayDeque<>();
        Set<Long> visited = new HashSet<>();
        stack.push(startId);
        while (!stack.isEmpty()) {
            Long current = stack.pop();
            if (!visited.add(current)) {
                continue;
            }
            if (Objects.equals(current, candidateAncestor)) {
                return true;
            }
            FamilyPerson node = activeById.get(current);
            if (node != null) {
                if (node.getFatherId() != null) {
                    stack.push(node.getFatherId());
                }
                if (node.getMotherId() != null) {
                    stack.push(node.getMotherId());
                }
            }
        }
        return false;
    }

    /** Keeps spouse_id bidirectional so setting A's spouse to B also sets B's spouse to A. */
    private void syncSpouseLinks(FamilyPerson person, Long oldSpouseId, Long newSpouseId,
            Map<Long, FamilyPerson> activeById) {
        if (Objects.equals(oldSpouseId, newSpouseId)) {
            return;
        }
        if (oldSpouseId != null) {
            FamilyPerson oldSpouse = activeById.get(oldSpouseId);
            if (oldSpouse != null && Objects.equals(oldSpouse.getSpouseId(), person.getId())) {
                oldSpouse.setSpouseId(null);
                persons.save(oldSpouse);
            }
        }
        if (newSpouseId != null) {
            FamilyPerson newSpouse = activeById.get(newSpouseId);
            if (newSpouse != null) {
                Long previousPartnerId = newSpouse.getSpouseId();
                if (previousPartnerId != null && !Objects.equals(previousPartnerId, person.getId())) {
                    FamilyPerson previousPartner = activeById.get(previousPartnerId);
                    if (previousPartner != null && Objects.equals(previousPartner.getSpouseId(), newSpouse.getId())) {
                        previousPartner.setSpouseId(null);
                        persons.save(previousPartner);
                    }
                }
                newSpouse.setSpouseId(person.getId());
                persons.save(newSpouse);
            }
        }
        persons.flush();
    }

    private Map<Long, FamilyPerson> activeMap(long familyId) {
        return persons.listOf(familyId).stream()
                .collect(Collectors.toMap(FamilyPerson::getId, Function.identity()));
    }

    /** "Giỗ Bà nội": yearly, lunar, from the year of death when it is known (so the count is right). */
    private Long createAnniversary(long familyId, long userId, FamilyPerson p) {
        if (!p.isDeceased() || p.getDeathLunarDay() == null) {
            throw new BusinessException(ErrorCode.ANNIVERSARY_NEEDS_DATE);
        }
        Integer lunarYear = p.getDeathDateSolar() == null ? null
                : LunarCalendar.toLunar(p.getDeathDateSolar()).year();
        String who = p.getNickname() != null ? p.getNickname() : p.getFullName();
        EventRequest req = new EventRequest(EventType.DEATH_ANNIVERSARY, "Giỗ " + who, null, null, CalendarType.LUNAR,
                null, p.getDeathLunarDay(), p.getDeathLunarMonth(), lunarYear, p.isDeathLunarLeap(), null,
                Recurrence.YEARLY, null, List.of(p.getId()));
        return events.create(familyId, userId, req).id();
    }

    private PersonResponse response(FamilyPerson p, LocalDate today, Long anniversaryEventId) {
        return new PersonResponse(p.getId(), p.getMemberId(), p.getFullName(), p.getNickname(), p.getGender(),
                p.getBirthDateSolar(), p.isDeceased(), p.getDeathDateSolar(), p.getDeathLunarDay(),
                p.getDeathLunarMonth(), p.isDeathLunarLeap(), nextAnniversary(p, today), anniversaryEventId,
                p.getFatherId(), p.getMotherId(), p.getSpouseId(), p.getGeneration());
    }

    /** The next giỗ from today: day 30 of a short month and leap origins follow the event policies. */
    private static LocalDate nextAnniversary(FamilyPerson p, LocalDate today) {
        if (!p.isDeceased() || p.getDeathLunarDay() == null) {
            return null;
        }
        OccurrenceCalculator.Rule rule = new OccurrenceCalculator.Rule(CalendarType.LUNAR, Recurrence.YEARLY, null,
                p.getDeathLunarDay(), p.getDeathLunarMonth(), null, false);
        return OccurrenceCalculator.expand(rule, today, today.plusDays(400)).stream()
                .map(OccurrenceCalculator.Occurrence::date).findFirst().orElse(null);
    }

    private FamilyPerson load(long familyId, long personId) {
        return persons.findByIdAndFamilyIdAndDeletedAtIsNull(personId, familyId)
                .orElseThrow(() -> new BusinessException(ErrorCode.PERSON_NOT_FOUND));
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(ClockConfig.VIETNAM));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
