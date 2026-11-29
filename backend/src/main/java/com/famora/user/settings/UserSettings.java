package com.famora.user.settings;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/** One person's settings; created on their first save. */
@Entity
@Table(name = "user_settings")
public class UserSettings {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "remind_minutes", nullable = false)
    private short remindMinutes;

    @Column(name = "death_anniversary_extra", nullable = false)
    private boolean deathAnniversaryExtra;

    @Column(name = "notify_new_events", nullable = false)
    private boolean notifyNewEvents;

    @Column(name = "calendar_view", nullable = false, length = 8)
    private String calendarView;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserSettings() {
    }

    UserSettings(Long userId) {
        this.userId = userId;
    }

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    void set(UserSettingsService.Prefs p) {
        remindMinutes = (short) (p.remindTime().getHour() * 60 + p.remindTime().getMinute());
        deathAnniversaryExtra = p.deathAnniversaryExtra();
        notifyNewEvents = p.notifyNewEvents();
        calendarView = p.calendarView().name();
    }

    UserSettingsService.Prefs toPrefs() {
        return new UserSettingsService.Prefs(java.time.LocalTime.of(remindMinutes / 60, remindMinutes % 60),
                deathAnniversaryExtra, notifyNewEvents, UserSettingsService.CalendarView.valueOf(calendarView));
    }

    Long getUserId() {
        return userId;
    }
}
