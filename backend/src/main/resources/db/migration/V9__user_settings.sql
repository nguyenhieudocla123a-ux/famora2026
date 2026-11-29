-- Each person's own settings. No row = all defaults (see UserSettingsService.Prefs.DEFAULT).
CREATE TABLE user_settings (
    user_id                  BIGINT      PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    -- the time of day reminders arrive, in minutes after midnight Vietnam time (480 = 08:00). A plain number
    -- rather than TIME, so no driver or JDBC time-zone setting can ever shift it.
    remind_minutes           SMALLINT    NOT NULL,
    death_anniversary_extra  BOOLEAN     NOT NULL,
    notify_new_events        BOOLEAN     NOT NULL,
    calendar_view            VARCHAR(8)  NOT NULL,
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT user_settings_minutes_check CHECK (remind_minutes BETWEEN 0 AND 1439),
    CONSTRAINT user_settings_view_check CHECK (calendar_view IN ('SOLAR', 'LUNAR'))
);

-- An event's reminder setting no longer has to carry a time: empty = "at my usual reminder time".
-- No app ever sent a time of its own, so every stored time is the old default and becomes empty.
ALTER TABLE event_reminders ALTER COLUMN remind_time DROP DEFAULT;
ALTER TABLE event_reminders ALTER COLUMN remind_time DROP NOT NULL;
UPDATE event_reminders SET remind_time = NULL;
