package com.famora.user.settings;

/** Published when a setting that shapes reminders changed; the reminder planner re-plans after commit. */
public record UserSettingsChanged(long userId) {
}
