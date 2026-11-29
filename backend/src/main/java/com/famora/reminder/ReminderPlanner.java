package com.famora.reminder;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import com.famora.calendar.event.EventChanged;
import com.famora.calendar.event.EventEnums.EventType;
import com.famora.calendar.event.EventService;
import com.famora.calendar.event.EventSnapshot;
import com.famora.calendar.occurrence.OccurrenceCalculator;
import com.famora.common.config.ClockConfig;
import com.famora.family.FamilyAccessService;
import com.famora.notification.NotificationService;
import com.famora.user.settings.UserSettingsChanged;
import com.famora.user.settings.UserSettingsService;
import com.famora.user.settings.UserSettingsService.Prefs;

/**
 * Plans reminders ahead: for each event and each family member, which reminders fire in the next
 * {@value #HORIZON_DAYS} days, written to reminder_schedules. Runs every night and again whenever an event
 * or a reminder setting changes. Running it again is always safe (see ReminderScheduleRepository.upsert).
 */
@Service
public class ReminderPlanner {

    private static final Logger log = LoggerFactory.getLogger(ReminderPlanner.class);

    /** How far ahead reminders are queued; the nightly run keeps the window moving. */
    public static final int HORIZON_DAYS = 30;
    private static final int MAX_OFFSET_DAYS = 30;
    private static final int KEEP_HISTORY_DAYS = 90;

    private final EventService events;
    private final FamilyAccessService access;
    private final ReminderSettingRepository settings;
    private final ReminderScheduleRepository schedules;
    private final NotificationService notifications;
    private final UserSettingsService userSettings;
    private final Clock clock;

    public ReminderPlanner(EventService events, FamilyAccessService access, ReminderSettingRepository settings,
            ReminderScheduleRepository schedules, NotificationService notifications, UserSettingsService userSettings,
            Clock clock) {
        this.events = events;
        this.access = access;
        this.settings = settings;
        this.schedules = schedules;
        this.notifications = notifications;
        this.userSettings = userSettings;
        this.clock = clock;
    }

    /** Re-plans one event after its change is committed (a failure here never undoes the user's edit). */
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onEventChanged(EventChanged changed) {
        replan(changed.eventId());
    }

    /** Someone changed their reminder time or death-anniversary setting: re-plan every event of their families. */
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onUserSettingsChanged(UserSettingsChanged changed) {
        for (long familyId : access.activeFamilyIds(changed.userId())) {
            for (EventSnapshot e : events.liveSnapshots(familyId)) {
                replan(e.id());
            }
        }
    }

    @Transactional
    public void replan(long eventId) {
        schedules.cancelPending(eventId);
        events.snapshot(eventId).ifPresent(e -> plan(e, Instant.now(clock)));
    }

    /** The nightly run: every live event of every live family, then housekeeping. Returns reminders queued. */
    @Transactional
    public int planAll() {
        Instant now = Instant.now(clock);
        int queued = 0;
        for (EventSnapshot e : events.liveSnapshots()) {
            schedules.cancelPending(e.id());
            queued += plan(e, now);
        }
        Instant before = now.minus(KEEP_HISTORY_DAYS, ChronoUnit.DAYS);
        int oldReminders = schedules.deleteFinishedBefore(before);
        int oldNotifications = notifications.deleteOlderThan(before);
        log.info("Reminder planner: {} reminders queued; removed {} old reminders and {} old notifications",
                queued, oldReminders, oldNotifications);
        return queued;
    }

    private int plan(EventSnapshot e, Instant now) {
        LocalDate today = LocalDate.ofInstant(now, ClockConfig.VIETNAM);
        LocalDate lastFireDay = today.plusDays(HORIZON_DAYS);
        // an occurrence up to 30 days after the window can still have a reminder inside it
        List<OccurrenceCalculator.Occurrence> occurrences =
                OccurrenceCalculator.expand(e.rule(), today, lastFireDay.plusDays(MAX_OFFSET_DAYS));
        if (occurrences.isEmpty()) {
            return 0;
        }
        Map<Long, ReminderSetting> personal = new HashMap<>();
        ReminderSetting family = null;
        for (ReminderSetting s : settings.findByEventId(e.id())) {
            if (s.getUserId() == null) {
                family = s;
            } else {
                personal.put(s.getUserId(), s);
            }
        }
        int queued = 0;
        List<Long> userIds = access.activeUserIds(e.familyId());
        Map<Long, Prefs> prefs = userSettings.forUsers(userIds);
        for (long userId : userIds) {
            Effective rule = Effective.of(personal.getOrDefault(userId, family), prefs.get(userId), e.type());
            for (OccurrenceCalculator.Occurrence o : occurrences) {
                for (int offset : rule.offsets()) {
                    LocalDate fireDay = o.date().minusDays(offset);
                    Instant fireAt = LocalDateTime.of(fireDay, rule.time()).atZone(ClockConfig.VIETNAM).toInstant();
                    // outside the window, or a day already gone: skipped. A time already past TODAY is still
                    // queued: the dispatcher sends it late on its next run (the server was off at 08:00, or this
                    // run came just before the dispatcher's). Its text ("Ngày mai: ...") is right all day.
                    if (fireDay.isAfter(lastFireDay) || fireDay.isBefore(today)) {
                        continue;
                    }
                    queued += schedules.upsert(e.id(), userId, o.date(), offset, fireAt);
                }
            }
        }
        return queued;
    }

    /**
     * What applies to one person for one event:
     * <ul>
     * <li>days: their own setting, else the event's family-wide one, else 7 and 1 days before;</li>
     * <li>a death anniversary also reminds 7 and 3 days before when they asked for extra reminders, unless the
     * days they chose are none at all (reminders off stays off);</li>
     * <li>time: the setting's own time if it has one, else their usual reminder time.</li>
     * </ul>
     */
    record Effective(Integer[] offsets, LocalTime time) {

        static final Integer[] DEFAULT_OFFSETS = {7, 1};
        static final Integer[] DEATH_EXTRA = {7, 3};

        static Effective of(ReminderSetting s, Prefs prefs, EventType type) {
            Integer[] offsets = s == null ? DEFAULT_OFFSETS : s.getOffsetDays();
            if (prefs.deathAnniversaryExtra() && type == EventType.DEATH_ANNIVERSARY && offsets.length > 0) {
                TreeSet<Integer> all = new TreeSet<>(Arrays.asList(offsets));
                all.addAll(Arrays.asList(DEATH_EXTRA));
                offsets = all.descendingSet().toArray(Integer[]::new);
            }
            LocalTime time = s != null && s.getRemindTime() != null ? s.getRemindTime() : prefs.remindTime();
            return new Effective(offsets, time);
        }
    }
}
