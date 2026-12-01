-- Phase 12: optional user phone number and OTP codes for password recovery via Email (Gmail) or Phone (SMS).
ALTER TABLE users
    ADD COLUMN phone VARCHAR(20);

CREATE UNIQUE INDEX users_phone_uk ON users (phone) WHERE phone IS NOT NULL;

CREATE TABLE password_reset_otps (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    channel       VARCHAR(10)  NOT NULL,
    destination   VARCHAR(254) NOT NULL,
    code_hash     VARCHAR(100) NOT NULL,
    attempts      SMALLINT     NOT NULL DEFAULT 0,
    expires_at    TIMESTAMPTZ  NOT NULL,
    consumed_at   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT password_reset_otps_channel_check CHECK (channel IN ('EMAIL', 'PHONE'))
);

CREATE INDEX password_reset_otps_lookup_idx
    ON password_reset_otps (channel, destination, created_at DESC)
    WHERE consumed_at IS NULL;
