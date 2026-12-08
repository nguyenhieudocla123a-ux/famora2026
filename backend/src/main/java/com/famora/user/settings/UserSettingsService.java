package com.famora.user.settings;

import java.time.LocalTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.notification.realtime.RealtimeSyncRequested;

/**
 * Each person's own settings: when reminders arrive, extra reminders for death anniversaries, whether to hear
 * about new events, and which calendar the month view shows large. Anyone without saved settings gets
 * {@link Prefs#DEFAULT}.
 */
@Service
public class UserSettingsService {

    private final UserSettingsRepository repo;
    private final ApplicationEventPublisher publisher;

    public UserSettingsService(UserSettingsRepository repo, ApplicationEventPublisher publisher) {
        this.repo = repo;
        this.publisher = publisher;
    }

    @Transactional(readOnly = true)
    public Prefs get(long userId) {
        return repo.findById(userId).map(UserSettings::toPrefs).orElse(Prefs.DEFAULT);
    }

    /** Settings for many people at once (the reminder planner); missing ones are the defaults. */
    @Transactional(readOnly = true)
    public Map<Long, Prefs> forUsers(Collection<Long> userIds) {
        Map<Long, Prefs> out = new HashMap<>();
        repo.findAllById(userIds).forEach(s -> out.put(s.getUserId(), s.toPrefs()));
        userIds.forEach(id -> out.putIfAbsent(id, Prefs.DEFAULT));
        return out;
    }

    /**
     * Saves the whole set. When something that shapes reminders changed, the reminder planner re-plans this
     * person's events after the commit (UserSettingsChanged).
     */
    @Transactional
    public Prefs update(long userId, Prefs next) {
        Prefs before = get(userId);
        UserSettings s = repo.findById(userId).orElseGet(() -> new UserSettings(userId));
        s.set(next);
        repo.saveAndFlush(s);
        if (!before.remindTime().equals(next.remindTime())
                || before.deathAnniversaryExtra() != next.deathAnniversaryExtra()) {
            publisher.publishEvent(new UserSettingsChanged(userId));
        }
        publisher.publishEvent(new RealtimeSyncRequested(List.of(userId), List.of("Settings")));
        return next;
    }

    public enum CalendarView {
        SOLAR,
        LUNAR
    }

    /**
     * @param remindTime            when reminders arrive (Vietnam time), unless an event says otherwise
     * @param deathAnniversaryExtra death anniversaries also remind 7 and 3 days before
     * @param notifyNewEvents       hear when someone adds an event to a family calendar
     * @param calendarView          which date the month grid shows large
     */
    public record Prefs(LocalTime remindTime, boolean deathAnniversaryExtra, boolean notifyNewEvents,
            CalendarView calendarView) {

        public static final Prefs DEFAULT = new Prefs(LocalTime.of(8, 0), false, true, CalendarView.SOLAR);
    }
}
