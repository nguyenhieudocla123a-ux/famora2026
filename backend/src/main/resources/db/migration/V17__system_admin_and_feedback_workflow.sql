-- System-level admin role and feedback triage workflow.
ALTER TABLE users
    ADD COLUMN system_role VARCHAR(16) NOT NULL DEFAULT 'USER',
    ADD CONSTRAINT users_system_role_check CHECK (system_role IN ('USER', 'ADMIN'));

ALTER TABLE user_feedback
    ADD COLUMN status     VARCHAR(16) NOT NULL DEFAULT 'NEW',
    ADD COLUMN admin_note TEXT,
    ADD COLUMN handled_by BIGINT REFERENCES users (id),
    ADD COLUMN handled_at TIMESTAMPTZ,
    ADD CONSTRAINT user_feedback_status_check CHECK (status IN ('NEW', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'));

CREATE INDEX user_feedback_status_idx ON user_feedback (status, created_at DESC);
