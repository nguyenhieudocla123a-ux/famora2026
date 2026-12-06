-- User feedback and bug reports submitted from the mobile app.
CREATE TABLE user_feedback (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id),
    category    VARCHAR(32)  NOT NULL,
    message     TEXT         NOT NULL,
    app_version VARCHAR(32),
    platform    VARCHAR(32),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT user_feedback_category_check CHECK (category IN ('BUG', 'FEATURE', 'CONTENT', 'OTHER'))
);

CREATE INDEX user_feedback_user_idx ON user_feedback (user_id, created_at DESC);
