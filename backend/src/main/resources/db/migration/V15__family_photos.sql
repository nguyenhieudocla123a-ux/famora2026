-- A photo an owner or admin picked for the family itself. Kept in the database like user_photos, so it survives
-- redeploys on hosts without a lasting disk. families.avatar_url (from V3) points at it; only members can fetch it.
CREATE TABLE family_photos (
    family_id    BIGINT      PRIMARY KEY REFERENCES families (id) ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL,
    data         BYTEA       NOT NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT family_photos_type_check CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp'))
);
