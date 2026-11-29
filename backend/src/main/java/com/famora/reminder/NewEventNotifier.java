package com.famora.reminder;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import com.famora.calendar.event.EventCreated;
import com.famora.calendar.event.EventService;
import com.famora.calendar.event.EventSnapshot;
import com.famora.calendar.occurrence.OccurrenceCalculator;
import com.famora.common.config.ClockConfig;
import com.famora.family.FamilyAccessService;
import com.famora.family.dto.MemberResponse;
import com.famora.notification.NotificationService;
import com.famora.user.settings.UserSettingsService;
import com.famora.user.settings.UserSettingsService.Prefs;

/**
 * "Bố đã thêm sự kiện mới": when someone adds an event, everyone else in the family who wants to know gets a
 * notification that opens it on its next date. Runs after the event is committed, in its own transaction, so a
 * failure here never undoes the event.
 */
@Component
public class NewEventNotifier {

    private static final Logger log = LoggerFactory.getLogger(NewEventNotifier.class);
    private static final int LOOK_AHEAD_DAYS = 400;

    private final EventService events;
    private final FamilyAccessService access;
    private final UserSettingsService userSettings;
    private final NotificationService notifications;
    private final Clock clock;

    public NewEventNotifier(EventService events, FamilyAccessService access, UserSettingsService userSettings,
            NotificationService notifications, Clock clock) {
        this.events = events;
        this.access = access;
        this.userSettings = userSettings;
        this.notifications = notifications;
        this.clock = clock;
    }

    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onCreated(EventCreated created) {
        try {
            events.snapshot(created.eventId()).ifPresent(e -> notifyFamily(e, created.createdBy()));
        } catch (RuntimeException ex) {
            log.warn("Could not announce new event {}", created.eventId(), ex);
        }
    }

    private void notifyFamily(EventSnapshot e, long createdBy) {
        List<MemberResponse> members = access.activeMembers(e.familyId());
        List<Long> others = members.stream().map(MemberResponse::userId).filter(id -> id != createdBy).toList();
        if (others.isEmpty()) {
            return;
        }
        Map<Long, Prefs> prefs = userSettings.forUsers(others);
        String who = members.stream().filter(m -> m.userId() == createdBy).findFirst()
                .map(NewEventNotifier::nameOf).orElse("Một thành viên");
        LocalDate today = LocalDate.now(clock.withZone(ClockConfig.VIETNAM));
        Optional<LocalDate> next = OccurrenceCalculator.expand(e.rule(), today, today.plusDays(LOOK_AHEAD_DAYS))
                .stream().map(OccurrenceCalculator.Occurrence::date).findFirst();
        String body = next.map(d -> e.title() + ": " + ReminderDispatcher.describe(d, e)).orElse(e.title());
        for (long userId : others) {
            if (prefs.get(userId).notifyNewEvents()) {
                notifications.create(userId, e.familyId(), "NEW_EVENT", who + " đã thêm sự kiện mới", body, "EVENT",
                        e.id(), next.orElse(null));
            }
        }
    }

    /** What the family calls them: their nickname here, else their name. */
    private static String nameOf(MemberResponse m) {
        return m.nickname() != null && !m.nickname().isBlank() ? m.nickname() : m.fullName();
    }
}
