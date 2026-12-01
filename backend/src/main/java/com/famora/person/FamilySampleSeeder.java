package com.famora.person;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.calendar.event.EventDtos.EventRequest;
import com.famora.calendar.event.EventEnums.CalendarType;
import com.famora.calendar.event.EventEnums.EventType;
import com.famora.calendar.event.EventEnums.Recurrence;
import com.famora.calendar.event.EventService;
import com.famora.common.config.ClockConfig;
import com.famora.family.Family;
import com.famora.family.FamilyAccessService;
import com.famora.family.FamilyRole;
import com.famora.family.FamilyService;
import com.famora.family.dto.MemberResponse;
import com.famora.notification.realtime.RealtimeSyncRequested;
import com.famora.person.FamilyPerson.Gender;
import com.famora.person.PersonDtos.PersonRequest;
import com.famora.person.PersonDtos.PersonResponse;
import com.famora.user.User;
import com.famora.user.UserRepository;

/**
 * Populates a family with realistic sample User accounts (Bố, Mẹ, Cô Út, Em Gái),
 * a 3-generation Vietnamese Family Tree (Ông Bà Nội -> Bố Mẹ & Cô Út -> Chủ nhà, Em Gái & Bé Bắp),
 * and sample Lunar Giỗ / Birthday / Reunion events so every family is immediately intuitive to explore.
 */
@Service
public class FamilySampleSeeder {

    public static final String DEMO_PASSWORD = "Demo1234";

    private record DemoAccountSpec(
            String email,
            String phone,
            String fullName,
            String nickname,
            Gender gender,
            LocalDate birthDate,
            String avatarPreset,
            FamilyRole role) {
    }

    private static final List<DemoAccountSpec> DEMO_ACCOUNTS = List.of(
            new DemoAccountSpec("bo.demo@famora.vn", "0912345001", "Nguyễn Văn Hùng", "Bố", Gender.MALE,
                    LocalDate.of(1970, 5, 12), "preset:bo", FamilyRole.ADMIN),
            new DemoAccountSpec("me.demo@famora.vn", "0912345002", "Trần Thị Lan", "Mẹ", Gender.FEMALE,
                    LocalDate.of(1973, 8, 24), "preset:me", FamilyRole.ADMIN),
            new DemoAccountSpec("co.ut.demo@famora.vn", "0912345003", "Nguyễn Thị Mai", "Cô Út", Gender.FEMALE,
                    LocalDate.of(1978, 11, 3), "preset:co", FamilyRole.MEMBER),
            new DemoAccountSpec("em.gai.demo@famora.vn", "0912345004", "Nguyễn Minh Anh", "Em Gái", Gender.FEMALE,
                    LocalDate.of(2004, 9, 18), "preset:be", FamilyRole.MEMBER));

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final FamilyService familyService;
    private final FamilyAccessService access;
    private final FamilyPersonRepository personRepo;
    private final PersonService personService;
    private final EventService eventService;
    private final ApplicationEventPublisher publisher;
    private final Clock clock;

    private volatile String cachedDemoHash;

    public FamilySampleSeeder(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            FamilyService familyService,
            FamilyAccessService access,
            FamilyPersonRepository personRepo,
            PersonService personService,
            EventService eventService,
            ApplicationEventPublisher publisher,
            Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.familyService = familyService;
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

    /** Seeds all existing non-personal families that currently have an empty family tree. */
    @Transactional
    public void seedAllEmptyFamilies() {
        for (DemoAccountSpec spec : DEMO_ACCOUNTS) {
            users.findByEmail(spec.email()).ifPresent(existing -> {
                if (existing.getPhone() == null && !users.existsByPhone(spec.phone())) {
                    existing.setPhone(spec.phone());
                    users.save(existing);
                }
            });
        }
        for (Family f : familyService.listNonPersonalActiveFamilies()) {
            if (personRepo.listOf(f.getId()).isEmpty()) {
                List<MemberResponse> active = access.activeMembers(f.getId());
                if (!active.isEmpty()) {
                    seedFamily(f.getId(), active.get(0).userId());
                }
            }
        }
    }

    /**
     * Ensures the 4 demo users exist and belong to {@code familyId}, then constructs a 3-generation
     * family tree around the family's existing human members if the tree is currently empty.
     */
    @Transactional
    public void seedFamily(long familyId, long actorUserId) {
        if (!personRepo.listOf(familyId).isEmpty()) {
            return;
        }

        // Snapshot existing human members BEFORE adding demo accounts so we link real users into Generation 3
        List<MemberResponse> humanMembers = access.activeMembers(familyId);

        Long boMemberId = null;
        Long meMemberId = null;
        Long coUtMemberId = null;
        Long emGaiMemberId = null;

        for (DemoAccountSpec spec : DEMO_ACCOUNTS) {
            User demoUser = getOrCreateDemoUser(spec);
            Long memberId = familyService.ensureMember(familyId, demoUser.getId(), spec.role(), spec.nickname());
            switch (spec.nickname()) {
                case "Bố" -> boMemberId = memberId;
                case "Mẹ" -> meMemberId = memberId;
                case "Cô Út" -> coUtMemberId = memberId;
                case "Em Gái" -> emGaiMemberId = memberId;
                default -> {
                }
            }
        }

        // Generation 1: Ông Nội ♥ Bà Nội (departed, with yearly Lunar Giỗ events)
        PersonResponse ongNoi = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Văn Phúc", "Ông nội", Gender.MALE, LocalDate.of(1942, 2, 10),
                true, null, 8, 4, false, null, true, null, null, null, 1));

        PersonResponse baNoi = personService.create(familyId, actorUserId, new PersonRequest(
                "Phạm Thị Hòa", "Bà nội", Gender.FEMALE, LocalDate.of(1945, 7, 19),
                true, null, 21, 10, false, null, true, null, null, ongNoi.id(), 1));

        // Generation 2: Bố ♥ Mẹ, and Cô Út (linked to real active FamilyMember accounts)
        PersonResponse bo = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Văn Hùng", "Bố", Gender.MALE, LocalDate.of(1970, 5, 12),
                false, null, null, null, false, boMemberId, false, ongNoi.id(), baNoi.id(), null, 2));

        PersonResponse me = personService.create(familyId, actorUserId, new PersonRequest(
                "Trần Thị Lan", "Mẹ", Gender.FEMALE, LocalDate.of(1973, 8, 24),
                false, null, null, null, false, meMemberId, false, null, null, bo.id(), 2));

        PersonResponse coUt = personService.create(familyId, actorUserId, new PersonRequest(
                "Nguyễn Thị Mai", "Cô Út", Gender.FEMALE, LocalDate.of(1978, 11, 3),
                false, null, null, null, false, coUtMemberId, false, ongNoi.id(), baNoi.id(), null, 2));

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

        if (emGaiMemberId != null && !personRepo.memberTaken(emGaiMemberId, null)) {
            personService.create(familyId, actorUserId, new PersonRequest(
                    "Nguyễn Minh Anh", "Em Gái", Gender.FEMALE, LocalDate.of(2004, 9, 18),
                    false, null, null, null, false, emGaiMemberId, false, bo.id(), me.id(), null, 3));
        }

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

    private User getOrCreateDemoUser(DemoAccountSpec spec) {
        return users.findByEmail(spec.email()).map(existing -> {
            if (existing.getPhone() == null && !users.existsByPhone(spec.phone())) {
                existing.setPhone(spec.phone());
                return users.saveAndFlush(existing);
            }
            return existing;
        }).orElseGet(() -> {
            User created = new User(spec.email(), demoPasswordHash(), spec.fullName());
            created.updateProfile(spec.fullName(), spec.birthDate(), spec.avatarPreset());
            if (!users.existsByPhone(spec.phone())) {
                created.setPhone(spec.phone());
            }
            return users.saveAndFlush(created);
        });
    }

    private String demoPasswordHash() {
        String h = cachedDemoHash;
        if (h == null) {
            synchronized (this) {
                h = cachedDemoHash;
                if (h == null) {
                    h = passwordEncoder.encode(DEMO_PASSWORD);
                    cachedDemoHash = h;
                }
            }
        }
        return h;
    }
}
