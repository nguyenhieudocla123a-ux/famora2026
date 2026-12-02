package com.famora.person;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.calendar.event.EventDtos.EventRequest;
import com.famora.calendar.event.EventEnums.CalendarType;
import com.famora.calendar.event.EventEnums.EventType;
import com.famora.calendar.event.EventEnums.Recurrence;
import com.famora.calendar.event.EventService;
import com.famora.common.config.ClockConfig;
import com.famora.family.FamilyAccessService;
import com.famora.family.FamilyRole;
import com.famora.family.dto.MemberResponse;
import com.famora.notification.realtime.RealtimeSyncRequested;
import com.famora.person.FamilyPerson.Gender;
import com.famora.person.PersonDtos.PersonRequest;
import com.famora.person.PersonDtos.PersonResponse;
import com.famora.user.User;
import com.famora.user.UserRepository;

/**
 * Fills an empty family tree with a sample 3-generation Vietnamese family (Ông Bà Nội -> Bố Mẹ & Cô Út ->
 * the family's real members, Em Gái & Bé Bắp) and two sample events, so a new family has something to explore.
 * <p>
 * Only on request (the "seed sample" choice when creating a family, or an admin's button), never by itself.
 * The sample people are entries in the tree, not accounts: nobody can sign in as them. (Earlier versions
 * created shared sign-in accounts with one fixed password and made them ADMIN of every family they were
 * seeded into, which let anyone who knew that password into other people's families; V13 locks them.)
 */
@Service
public class FamilySampleSeeder {

    private final UserRepository users;
    private final FamilyAccessService access;
    private final FamilyPersonRepository personRepo;
    private final PersonService personService;
    private final EventService eventService;
    private final ApplicationEventPublisher publisher;
    private final Clock clock;

    public FamilySampleSeeder(
            UserRepository users,
            FamilyAccessService access,
            FamilyPersonRepository personRepo,
            PersonService personService,
            EventService eventService,
            ApplicationEventPublisher publisher,
            Clock clock) {
        this.users = users;
        this.access = access;
        this.personRepo = personRepo;
        this.personService = personService;
        this.eventService = eventService;
        this.publisher = publisher;
        this.clock = clock;
    }

    /** Triggered by an ADMIN/OWNER via REST endpoint. Idempotent if the tree already has people. */
    @Transactional
    public List<PersonResponse> seedByAdmin(long familyId, long callerUserId) {
        access.require(familyId, callerUserId, FamilyRole.ADMIN);
        seedFamily(familyId, callerUserId);
        return personService.list(familyId, callerUserId);
    }

    /**
     * Builds the sample 3-generation tree around the family's real members, if the tree is still empty.
     * Adds no accounts and no members: the sample people exist only in the tree.
     */
    @Transactional
    public void seedFamily(long familyId, long actorUserId) {
        if (!personRepo.listOf(familyId).isEmpty()) {
            return;
        }

        // the family's real members become Generation 3, linked to their own accounts
        List<MemberResponse> humanMembers = access.activeMembers(familyId);

        // Generation 1: Ông Nội ♥ Bà Nội (departed, with yearly Lunar Giỗ events)
        PersonResponse ongNoi = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Văn Phúc", "Ông nội", Gender.MALE, LocalDate.of(1942, 2, 10),
                true, null, 8, 4, false, null, true, null, null, null, 1));

        PersonResponse baNoi = personService.create(familyId, actorUserId, new PersonRequest(
                "Phạm Thị Hòa", "Bà nội", Gender.FEMALE, LocalDate.of(1945, 7, 19),
                true, null, 21, 10, false, null, true, null, null, ongNoi.id(), 1));

        // Generation 2: Bố ♥ Mẹ, and Cô Út (sample people, no accounts)
        PersonResponse bo = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Văn Hùng", "Bố", Gender.MALE, LocalDate.of(1970, 5, 12),
                false, null, null, null, false, null, false, ongNoi.id(), baNoi.id(), null, 2));

        PersonResponse me = personService.create(familyId, actorUserId, new PersonRequest(
                "Trần Thị Lan", "Mẹ", Gender.FEMALE, LocalDate.of(1973, 8, 24),
                false, null, null, null, false, null, false, null, null, bo.id(), 2));

        PersonResponse coUt = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Thị Mai", "Cô Út", Gender.FEMALE, LocalDate.of(1978, 11, 3),
                false, null, null, null, false, null, false, ongNoi.id(), baNoi.id(), null, 2));

        // Generation 3: All existing real human members + Em Gái + Bé Bắp (cousin)
        for (MemberResponse hm : humanMembers) {
            if (!personRepo.memberTaken(hm.id(), null)) {
                User u = users.findById(hm.userId()).orElse(null);
                LocalDate dob = u != null ? u.getDateOfBirth() : null;
                String nick = hm.nickname() != null ? hm.nickname()
                        : (Objects.equals(hm.userId(), actorUserId) ? "Anh Cả" : null);
                personService.create(familyId, actorUserId, new PersonRequest(
                        hm.fullName(), nick, null, dob,
                        false, null, null, null, false, hm.id(), false, bo.id(), me.id(), null, 3));
            }
        }

        personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Minh Anh", "Em Gái", Gender.FEMALE, LocalDate.of(2004, 9, 18),
                false, null, null, null, false, null, false, bo.id(), me.id(), null, 3));

        personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Gia Bảo", "Bé Bắp", Gender.MALE, LocalDate.of(2019, 3, 14),
                false, null, null, null, false, null, false, null, coUt.id(), null, 3));

        // Add two warm upcoming family events so Home & Calendar look lively immediately
        LocalDate today = LocalDate.now(clock.withZone(ClockConfig.VIETNAM));
        eventService.create(familyId, actorUserId, new EventRequest(
                EventType.FAMILY_EVENT,
                "Bữa cơm sum họp cuối tuần",
                "Cả nhà về ăn cơm tối và trò chuyện cuối tuần.",
                "Nhà Bố Mẹ",
                CalendarType.SOLAR,
                today.plusDays(3),
                null, null, null, false,
                LocalTime.of(18, 30),
                Recurrence.NONE,
                null,
                List.of(bo.id(), me.id())));

        eventService.create(familyId, actorUserId, new EventRequest(
                EventType.BIRTHDAY,
                "Sinh nhật Mẹ",
                "Chuẩn bị hoa tươi và bánh kem mừng sinh nhật Mẹ.",
                "Tại nhà",
                CalendarType.SOLAR,
                LocalDate.of(1973, 8, 24),
                null, null, null, false,
                LocalTime.of(19, 0),
                Recurrence.YEARLY,
                null,
                List.of(me.id())));

        publisher.publishEvent(new RealtimeSyncRequested(
                access.activeUserIds(familyId),
                List.of("Families", "Family", "Members", "Persons", "Events")));
    }
}
