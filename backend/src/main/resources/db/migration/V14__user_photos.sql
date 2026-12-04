-- A photo someone took or picked for their own avatar. The app shrinks it first (a few dozen KB), and it is kept
-- in the database so it survives redeploys on hosts without a lasting disk. Only family members can fetch it.
CREATE TABLE user_photos (
    user_id      BIGINT      PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL,
    data         BYTEA       NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT user_photos_type_check CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))
);
