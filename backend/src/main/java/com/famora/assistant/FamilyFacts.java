package com.famora.assistant;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.famora.calendar.event.EventDtos.OccurrenceResponse;
import com.famora.calendar.event.EventService;
import com.famora.calendar.event.EventSnapshot;
import com.famora.calendar.lunar.CanChi;
import com.famora.calendar.lunar.Holidays;
import com.famora.calendar.lunar.LunarCalendar;
import com.famora.calendar.lunar.LunarDate;
import com.famora.calendar.occurrence.OccurrenceCalculator;
import com.famora.common.config.ClockConfig;
import com.famora.family.FamilyAccessService;
import com.famora.family.FamilyRole;
import com.famora.family.FamilyService;
import com.famora.family.dto.MemberResponse;
import com.famora.person.FamilyPerson.Gender;
import com.famora.person.PersonDtos.PersonResponse;
import com.famora.person.PersonService;
import com.famora.user.UserRepository;

/**
 * What the assistant may know about one family, gathered for the person asking (a member, checked here):
 * the family's name, today, who is asking, the family tree and the next 60 days of events.
 * Deliberately left out: emails, phone numbers, other people's accounts. This text is sent to Google Gemini.
 */
@Component
public class FamilyFacts {

    static final int UPCOMING_DAYS = 60;
    /** Every event of the family is listed once (its next date), so the assistant never drafts a duplicate. */
    static final int ALL_EVENTS_LIMIT = 120;
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final FamilyAccessService access;
    private final FamilyService families;
    private final PersonService persons;
    private final EventService events;
    private final UserRepository users;
    private final Clock clock;

    public FamilyFacts(FamilyAccessService access, FamilyService families, PersonService persons, EventService events,
            UserRepository users, Clock clock) {
        this.access = access;
        this.families = families;
        this.persons = persons;
        this.events = events;
        this.users = users;
        this.clock = clock;
    }

    /** Everything about one family that the assistant may use, as seen by {@code userId}. */
    public record Snapshot(String familyName, LocalDate today, LocalTime nowTime, String askerName, Long askerPersonId,
            List<MemberResponse> members, List<PersonResponse> people, List<OccurrenceResponse> upcoming,
            List<KnownEvent> allEvents, List<UpcomingHoliday> upcomingHolidays) {

        public Optional<PersonResponse> person(long id) {
            return people.stream().filter(p -> p.id() == id).findFirst();
        }

        public Map<Long, String> names() {
            Map<Long, String> m = new HashMap<>();
            people.forEach(p -> m.put(p.id(), displayName(p)));
            return m;
        }
    }

    public record UpcomingHoliday(LocalDate date, String name, boolean lunar, boolean publicHoliday) {
    }

    @Transactional(readOnly = true)
    public Snapshot load(long familyId, long userId) {
        access.requireMember(familyId, userId);
        String familyName = families.get(familyId, userId).name();
        List<MemberResponse> activeMembers = access.activeMembers(familyId);
        List<PersonResponse> people = persons.list(familyId, userId);
        List<OccurrenceResponse> upcoming = events.upcoming(familyId, userId, UPCOMING_DAYS);
        ZonedDateTime nowVn = ZonedDateTime.now(clock.withZone(ClockConfig.VIETNAM));
        LocalDate today = nowVn.toLocalDate();
        LocalTime nowTime = nowVn.toLocalTime();
        List<KnownEvent> all = events.liveSnapshots(familyId).stream()
                .map(e -> known(e, today))
                .sorted(Comparator.comparing(KnownEvent::next, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(ALL_EVENTS_LIMIT)
                .toList();
        List<UpcomingHoliday> holidays = collectUpcomingHolidays(today, UPCOMING_DAYS);
        String askerName = users.findById(userId).map(u -> u.getFullName()).orElse("Thành viên");
        Long memberId = activeMembers.stream().filter(m -> m.userId() == userId).findFirst()
                .map(MemberResponse::id).orElse(null);
        Long askerPersonId = memberId == null ? null
                : people.stream().filter(p -> memberId.equals(p.memberId())).findFirst().map(PersonResponse::id)
                        .orElse(null);
        return new Snapshot(familyName, today, nowTime, askerName, askerPersonId, activeMembers, people, upcoming, all,
                holidays);
    }

    private static List<UpcomingHoliday> collectUpcomingHolidays(LocalDate start, int days) {
        List<UpcomingHoliday> list = new ArrayList<>();
        for (int i = 0; i <= days; i++) {
            LocalDate d = start.plusDays(i);
            for (Holidays.Holiday h : Holidays.on(d)) {
                list.add(new UpcomingHoliday(d, h.name(), h.lunar(), h.publicHoliday()));
            }
        }
        return list;
    }

    /** An event already in the family calendar, with its next date (none if it is over). */
    public record KnownEvent(String title, String type, boolean yearly, LocalDate next) {
    }

    private static KnownEvent known(EventSnapshot e, LocalDate today) {
        LocalDate next = OccurrenceCalculator.expand(e.rule(), today, today.plusDays(400)).stream()
                .map(OccurrenceCalculator.Occurrence::date).findFirst().orElse(null);
        return new KnownEvent(e.title(), e.type().name(),
                e.rule().recurrence() == com.famora.calendar.event.EventEnums.Recurrence.YEARLY, next);
    }

    /** The facts as text, one line per person and per event; ids (P12) let answers point at people. */
    public static String render(Snapshot s) {
        LunarDate todayLunar = LunarCalendar.toLunar(s.today());
        StringBuilder sb = new StringBuilder();
        sb.append("Gia đình: ").append(s.familyName()).append('\n');
        sb.append("Hôm nay: ").append(day(s.today())).append('\n');
        sb.append("Giờ hiện tại (Việt Nam): ").append(s.nowTime().format(TIME)).append('\n');
        sb.append("Can Chi hôm nay: ngày ").append(CanChi.ofDay(s.today()))
                .append(", tháng ").append(CanChi.ofMonth(todayLunar.month(), todayLunar.year()))
                .append(" (").append(CanChi.monthName(todayLunar.month())).append(")")
                .append(", năm ").append(CanChi.ofYear(todayLunar.year())).append('\n');
        sb.append("Người đang hỏi: ").append(s.askerName());
        if (s.askerPersonId() != null) {
            sb.append(" (trong cây gia phả là P").append(s.askerPersonId()).append(')');
        }
        sb.append("\n\nThành viên đang dùng app trong gia đình (").append(s.members().size()).append(" người):\n");
        for (MemberResponse m : s.members()) {
            sb.append("- ").append(m.fullName());
            if (m.nickname() != null) {
                sb.append(" (gọi là \"").append(m.nickname()).append("\")");
            }
            sb.append(" [").append(roleName(m.role())).append("]\n");
        }
        sb.append("\nCây gia phả:\n");
        if (s.people().isEmpty()) {
            sb.append("(chưa có ai)\n");
        }
        for (PersonResponse p : s.people()) {
            sb.append("- P").append(p.id()).append(": ").append(p.fullName());
            if (p.nickname() != null) {
                sb.append(" (gọi là \"").append(p.nickname()).append("\")");
            }
            sb.append(", ").append(p.gender() == Gender.MALE ? "nam" : p.gender() == Gender.FEMALE ? "nữ" : "không rõ giới tính");
            if (p.birthDateSolar() != null) {
                sb.append(", sinh ").append(p.birthDateSolar().format(DATE));
            }
            if (p.deceased()) {
                sb.append(", đã mất");
                if (p.deathLunarDay() != null && p.deathLunarMonth() != null) {
                    sb.append(", giỗ ngày ").append(p.deathLunarDay()).append('/').append(p.deathLunarMonth())
                            .append(p.deathLunarLeap() ? " nhuận" : "").append(" âm lịch");
                }
            }
            if (p.fatherId() != null) {
                sb.append(", bố là P").append(p.fatherId());
            }
            if (p.motherId() != null) {
                sb.append(", mẹ là P").append(p.motherId());
            }
            if (p.spouseId() != null) {
                sb.append(", vợ/chồng là P").append(p.spouseId());
            }
            sb.append('\n');
        }
        sb.append("\nSự kiện trong ").append(UPCOMING_DAYS).append(" ngày tới:\n");
        if (s.upcoming().isEmpty()) {
            sb.append("(không có)\n");
        }
        for (OccurrenceResponse o : s.upcoming()) {
            sb.append("- ").append(day(o.date())).append(": ").append(o.title()).append(" [")
                    .append(typeName(o.type().name())).append(']');
            if (o.startTime() != null) {
                sb.append(" lúc ").append(o.startTime());
            }
            if (o.location() != null) {
                sb.append(" tại ").append(o.location());
            }
            if (o.anniversary() != null) {
                sb.append(" (lần thứ ").append(o.anniversary()).append(')');
            }
            sb.append('\n');
        }
        sb.append("\nTất cả sự kiện đã có trong lịch (lần diễn ra tới):\n");
        if (s.allEvents().isEmpty()) {
            sb.append("(chưa có)\n");
        }
        for (KnownEvent k : s.allEvents()) {
            sb.append("- ").append(k.title()).append(" [").append(typeName(k.type())).append(k.yearly() ? ", hằng năm" : "")
                    .append("]: ").append(k.next() == null ? "đã qua" : day(k.next())).append('\n');
        }
        sb.append("\nNgày lễ Việt Nam trong ").append(UPCOMING_DAYS).append(" ngày tới:\n");
        if (s.upcomingHolidays().isEmpty()) {
            sb.append("(không có)\n");
        }
        for (UpcomingHoliday h : s.upcomingHolidays()) {
            sb.append("- ").append(day(h.date())).append(": ").append(h.name())
                    .append(h.lunar() ? " (Âm lịch)" : " (Dương lịch)")
                    .append(h.publicHoliday() ? " [Nghỉ lễ]" : "").append('\n');
        }
        return sb.toString();
    }

    private static String roleName(FamilyRole role) {
        return switch (role) {
            case OWNER -> "Chủ nhà";
            case ADMIN -> "Quản trị viên";
            case MEMBER -> "Thành viên";
        };
    }

    /** "Thứ Bảy 28/11/2026 (âm lịch 19/10/2026)" */
    public static String day(LocalDate d) {
        LunarDate l = LunarCalendar.toLunar(d);
        return weekday(d.getDayOfWeek()) + " " + d.format(DATE) + " (âm lịch " + l.day() + "/" + l.month()
                + (l.leap() ? " nhuận" : "") + "/" + l.year() + ")";
    }

    public static String displayName(PersonResponse p) {
        return p.nickname() != null ? p.fullName() + " (" + p.nickname() + ")" : p.fullName();
    }

    static String typeName(String type) {
        return switch (type) {
            case "BIRTHDAY" -> "sinh nhật";
            case "DEATH_ANNIVERSARY" -> "ngày giỗ";
            case "WEDDING_ANNIVERSARY" -> "kỷ niệm cưới";
            case "FAMILY_EVENT" -> "sự kiện gia đình";
            case "IMPORTANT_DAY" -> "ngày quan trọng";
            case "HOLIDAY" -> "ngày lễ";
            default -> type;
        };
    }

    private static String weekday(DayOfWeek d) {
        return switch (d) {
            case MONDAY -> "Thứ Hai";
            case TUESDAY -> "Thứ Ba";
            case WEDNESDAY -> "Thứ Tư";
            case THURSDAY -> "Thứ Năm";
            case FRIDAY -> "Thứ Sáu";
            case SATURDAY -> "Thứ Bảy";
            case SUNDAY -> "Chủ nhật";
        };
    }
}
