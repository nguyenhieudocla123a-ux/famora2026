-- Security fix: the old family sample seeder created four shared sign-in accounts (bo/me/co.ut/em.gai
-- .demo@famora.vn) with one fixed password written in the source code, and made them ADMIN or MEMBER of
-- every family it was run on. Anyone who knew that password could open those families.
-- Nothing is deleted (their past events and notifications stay readable); the accounts are locked so
-- they can no longer sign in, every session they hold is revoked, and they leave every family.

-- the sample people in family trees stay, no longer linked to the removed memberships
UPDATE family_persons SET member_id = NULL
WHERE member_id IN (
    SELECT m.id FROM family_members m JOIN users u ON u.id = m.user_id
    WHERE u.email IN ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn', 'em.gai.demo@famora.vn')
);

-- their own personal calendars go with them (soft delete, like any family)
UPDATE families SET deleted_at = now()
WHERE personal AND deleted_at IS NULL
  AND id IN (SELECT m.family_id FROM family_members m JOIN users u ON u.id = m.user_id
             WHERE m.role = 'OWNER' AND m.status = 'ACTIVE'
               AND u.email IN ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn',
                               'em.gai.demo@famora.vn'));

UPDATE family_members SET status = 'REMOVED', left_at = now()
WHERE status = 'ACTIVE'
  AND user_id IN (SELECT id FROM users WHERE email IN
      ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn', 'em.gai.demo@famora.vn'));

UPDATE refresh_tokens SET revoked_at = now()
WHERE revoked_at IS NULL
  AND user_id IN (SELECT id FROM users WHERE email IN
      ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn', 'em.gai.demo@famora.vn'));

UPDATE reminder_schedules SET status = 'CANCELLED'
WHERE status = 'PENDING'
  AND user_id IN (SELECT id FROM users WHERE email IN
      ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn', 'em.gai.demo@famora.vn'));

UPDATE users SET status = 'LOCKED', password_hash = NULL
WHERE email IN ('bo.demo@famora.vn', 'me.demo@famora.vn', 'co.ut.demo@famora.vn', 'em.gai.demo@famora.vn');
