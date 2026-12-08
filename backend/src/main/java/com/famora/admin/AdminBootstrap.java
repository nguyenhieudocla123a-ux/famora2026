package com.famora.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Optionally promotes comma-separated emails from {@code ADMIN_EMAILS} to {@code SystemRole.ADMIN} on startup
 * so production deployments (e.g. Render) can designate an administrator via environment variables alone.
 * Accounts created after startup are promoted when they sign in (see {@code AuthService}).
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final JdbcTemplate jdbc;
    private final AdminEmails adminEmails;

    public AdminBootstrap(JdbcTemplate jdbc, AdminEmails adminEmails) {
        this.jdbc = jdbc;
        this.adminEmails = adminEmails;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String email : adminEmails.all()) {
            int updated = jdbc.update(
                    "UPDATE users SET system_role = 'ADMIN', updated_at = now() WHERE email = ? AND status = 'ACTIVE' AND system_role <> 'ADMIN'",
                    email);
            if (updated > 0) {
                log.info("Promoted {} to system ADMIN via ADMIN_EMAILS", email);
            }
        }
    }
}
