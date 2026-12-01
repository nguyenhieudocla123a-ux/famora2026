-- Phase 11: genealogical links (father, mother, spouse, optional generation) for the interactive Family Tree.
ALTER TABLE family_persons
    ADD COLUMN father_id  BIGINT REFERENCES family_persons (id) ON DELETE SET NULL,
    ADD COLUMN mother_id  BIGINT REFERENCES family_persons (id) ON DELETE SET NULL,
    ADD COLUMN spouse_id  BIGINT REFERENCES family_persons (id) ON DELETE SET NULL,
    ADD COLUMN generation SMALLINT;

ALTER TABLE family_persons
    ADD CONSTRAINT family_persons_no_self_relation CHECK (
        (father_id IS NULL OR father_id <> id)
        AND (mother_id IS NULL OR mother_id <> id)
        AND (spouse_id IS NULL OR spouse_id <> id)
        AND (father_id IS NULL OR mother_id IS NULL OR father_id <> mother_id)
    ),
    ADD CONSTRAINT family_persons_generation_check CHECK (
        generation IS NULL OR (generation BETWEEN 1 AND 20)
    );

CREATE INDEX family_persons_father_idx ON family_persons (father_id) WHERE deleted_at IS NULL AND father_id IS NOT NULL;
CREATE INDEX family_persons_mother_idx ON family_persons (mother_id) WHERE deleted_at IS NULL AND mother_id IS NOT NULL;
CREATE INDEX family_persons_spouse_idx ON family_persons (spouse_id) WHERE deleted_at IS NULL AND spouse_id IS NOT NULL;
